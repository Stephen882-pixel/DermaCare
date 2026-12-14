import { addMinutes, undoMinutes } from '@dermacare/shared'
import createError, { isHttpError } from 'http-errors'
import type { Transaction } from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { recordActivity } from '../../activity/index.ts'
import {
  changeBooking,
  explainOverlap,
  listAppointments,
  lockAppointments,
} from '../../appointments/index.ts'
import { sendMessage } from '../../messages/index.ts'
import { lockPractitioner, setAbsenceConfirmed } from '../../practitioners/index.ts'
import { toPlanDto } from '../dtos/plan.dto.ts'
import type { PlanChange } from '../models/plan-change.model.ts'
import type { Plan } from '../models/plan.model.ts'
import { markOutdated } from '../repositories/plan.repository.ts'
import { getPlan, lockPlan } from './plan.service.ts'

type Place = { practitionerId: number; startsAt: Date }
type Move = { appointmentId: number; patientName: string; from: Place; to: Place }

function refuse(problems: string[]) {
  return createError(409, problems.join('. '), { isOutdated: true })
}

function toMove(change: PlanChange): Move {
  const { appointment, fromPractitionerId, fromStartsAt, toPractitionerId, toStartsAt } = change
  const patientName = appointment.patient.name
  if (!toPractitionerId || !toStartsAt) {
    throw createError(409, `Choose a new time for ${patientName} first`)
  }

  return {
    appointmentId: appointment.id,
    patientName,
    from: { practitionerId: fromPractitionerId, startsAt: fromStartsAt },
    to: { practitionerId: toPractitionerId, startsAt: toStartsAt },
  }
}

async function findProblems(moves: Move[], transaction: Transaction) {
  const ids = moves.map(({ appointmentId }) => appointmentId)
  const appointments = await lockAppointments(ids, transaction)

  return moves.flatMap(({ appointmentId, patientName, from, to }) => {
    const current = appointments.find(({ id }) => id === appointmentId)
    const isUnchanged =
      current?.status === 'booked' &&
      current.practitionerId === from.practitionerId &&
      current.startsAt.getTime() === from.startsAt.getTime()

    if (!isUnchanged) return `The booking of ${patientName} has changed`
    if (to.startsAt <= new Date()) return `The time planned for ${patientName} has passed`
    return []
  })
}

async function findNewBookings({ absence, changes }: Plan, transaction: Transaction) {
  if (!absence) return []
  await lockPractitioner(absence.practitionerId, transaction)
  const bookings = await listAppointments(
    {
      practitionerId: absence.practitionerId,
      from: absence.fromDate,
      to: absence.toDate,
      status: 'booked',
    },
    transaction,
  )

  const plannedIds = changes.map(({ appointmentId }) => appointmentId)
  return bookings
    .filter(({ id, startsAt }) => !plannedIds.includes(id) && new Date(startsAt) > new Date())
    .map(({ patient }) => `${patient.name} has a new booking`)
}

async function moveAll(userId: number, moves: Move[], transaction: Transaction) {
  for (const { appointmentId, patientName, to } of moves) {
    try {
      await changeBooking(userId, appointmentId, to, transaction)
    } catch (error) {
      const reason = explainOverlap(error)
      throw isHttpError(reason) ? refuse([`${patientName}: ${reason.message}`]) : reason
    }
  }
}

async function sendMessages(
  userId: number,
  plan: Plan,
  kind: 'moved' | 'correction',
  transaction: Transaction,
) {
  for (const { appointmentId, patient, message, undoMessage } of toPlanDto(plan).changes) {
    const text = kind === 'moved' ? message! : undoMessage!
    const { id: patientId, phone } = patient
    await sendMessage(userId, { patientId, appointmentId, kind, phone, text }, transaction)
  }
}

export async function approvePlan(userId: number, id: number) {
  try {
    await sequelize.transaction(async (transaction) => {
      const plan = await lockPlan(id, 'open', transaction)
      const moves = plan.changes.map(toMove)

      const problems = [
        ...(await findProblems(moves, transaction)),
        ...(await findNewBookings(plan, transaction)),
      ]
      if (problems.length > 0) throw refuse(problems)

      await moveAll(userId, moves, transaction)
      if (plan.absenceId) await setAbsenceConfirmed(plan.absenceId, true, transaction)
      await plan.update(
        { status: 'done', approvedBy: userId, approvedAt: new Date() },
        { transaction },
      )
      await recordActivity(userId, 'plan.approved', { planId: id }, transaction)
      await sendMessages(userId, plan, 'moved', transaction)
    })
  } catch (error) {
    if (isHttpError(error) && error.isOutdated) await markOutdated(id)
    throw error
  }
  return getPlan(id)
}

export async function cancelPlan(userId: number, id: number) {
  await sequelize.transaction(async (transaction) => {
    const plan = await lockPlan(id, 'open', transaction)
    await plan.update({ status: 'cancelled' }, { transaction })
    await recordActivity(userId, 'plan.cancelled', { planId: id }, transaction)
  })
  return getPlan(id)
}

export async function undoPlan(userId: number, id: number) {
  await sequelize.transaction(async (transaction) => {
    const plan = await lockPlan(id, 'done', transaction)
    if (addMinutes(plan.approvedAt!, undoMinutes) < new Date()) {
      throw createError(409, `A plan can only be undone for ${undoMinutes} minutes`)
    }

    const moves = plan.changes
      .map(toMove)
      .map((move) => ({ ...move, from: move.to, to: move.from }))
    const problems = await findProblems(moves, transaction)
    if (problems.length > 0) throw refuse(problems)

    if (plan.absenceId) await setAbsenceConfirmed(plan.absenceId, false, transaction)
    await moveAll(userId, moves, transaction)
    await plan.update({ status: 'undone' }, { transaction })
    await recordActivity(userId, 'plan.undone', { planId: id }, transaction)
    await sendMessages(userId, plan, 'correction', transaction)
  })
  return getPlan(id)
}
