import {
  addDays,
  addMinutes,
  type AppointmentDto,
  clinicDay,
  type SlotDto,
  type PlanStatus,
} from '@dermacare/shared'
import createError from 'http-errors'
import type { CreationAttributes, Transaction } from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { recordActivity } from '../../activity/index.ts'
import { getAppointment, listAppointments } from '../../appointments/index.ts'
import { createAbsence, getPractitioner } from '../../practitioners/index.ts'
import type { EditChangeDto } from '../dtos/edit-change.dto.ts'
import type { FindChangeSlotsDto as Search } from '../dtos/find-change-slots.dto.ts'
import type { PlanAbsenceDto } from '../dtos/plan-absence.dto.ts'
import { toPlanDto } from '../dtos/plan.dto.ts'
import type { PlanChange } from '../models/plan-change.model.ts'
import type { Plan } from '../models/plan.model.ts'
import * as planRepository from '../repositories/plan.repository.ts'
import { findNewTimes, pickNearest, type TakenTime } from './new-times.ts'

const searchDaysAfterAbsence = 14

export async function savePlan(
  userId: number,
  data: CreationAttributes<Plan>,
  changes: CreationAttributes<PlanChange>[],
  transaction: Transaction,
) {
  const { id } = await planRepository.createPlan(data, changes, transaction)
  await recordActivity(userId, 'plan.created', { planId: id }, transaction)
  return id
}

function explainChoice(booking: AppointmentDto, slot?: SlotDto) {
  if (!slot) return 'No free time found'
  if (booking.onlyWithPractitioner) return `Only wants to see ${booking.practitioner.name}`
  if (slot.startsAt === booking.startsAt) return 'Same time with someone else'
  return 'Nobody else is free at the same time'
}

export async function planAbsence(
  userId: number,
  practitionerId: number,
  { from, to, reason }: PlanAbsenceDto,
) {
  await getPractitioner(practitionerId)

  const bookings = await listAppointments({ practitionerId, from, to, status: 'booked' })
  const affected = bookings.filter(({ startsAt }) => new Date(startsAt) > new Date())
  const away = { practitionerId, from, to }
  const taken: TakenTime[] = []
  const changes: CreationAttributes<PlanChange>[] = []

  for (const booking of affected) {
    const startsAt = new Date(booking.startsAt)
    const slots = await findNewTimes({
      booking,
      away,
      taken,
      from: clinicDay(startsAt).date,
      to: addDays(to, searchDaysAfterAbsence),
    })
    const slot = pickNearest(slots, startsAt)

    if (slot) {
      taken.push({ ...slot, practitionerId: slot.practitioner.id, patientId: booking.patient.id })
    }
    changes.push({
      appointmentId: booking.id,
      fromPractitionerId: practitionerId,
      fromStartsAt: startsAt,
      toPractitionerId: slot?.practitioner.id ?? null,
      toStartsAt: slot ? new Date(slot.startsAt) : null,
      reason: explainChoice(booking, slot),
    })
  }

  const planId = await sequelize.transaction(async (transaction) => {
    const absence = await createAbsence(
      { practitionerId, fromDate: from, toDate: to, reason },
      transaction,
    )
    return savePlan(userId, { kind: 'absence', absenceId: absence.id }, changes, transaction)
  })
  return getPlan(planId)
}

export async function lockPlan(id: number, expected: PlanStatus, transaction: Transaction) {
  await planRepository.lockPlan(id, transaction)
  const plan = await findPlan(id, transaction)
  if (plan.status !== expected) throw createError(409, `This plan is ${plan.status}`)
  return plan
}

async function findPlan(id: number, transaction?: Transaction) {
  const plan = await planRepository.findPlanById(id, transaction)
  if (!plan) throw createError(404, 'Plan not found')
  return plan
}

export async function getPlan(id: number) {
  return toPlanDto(await findPlan(id))
}

function listTakenTimes(changes: PlanChange[]): TakenTime[] {
  return changes.flatMap(({ appointment, toPractitionerId, toStartsAt }) => {
    if (!toPractitionerId || !toStartsAt) return []
    const endsAt = addMinutes(toStartsAt, appointment.service.durationMinutes)
    return {
      practitionerId: toPractitionerId,
      patientId: appointment.patientId,
      startsAt: toStartsAt.toISOString(),
      endsAt: endsAt.toISOString(),
    }
  })
}

async function findTimesForChange({ absence, changes }: Plan, changeId: number, search: Search) {
  const change = changes.find(({ id }) => id === changeId)
  if (!change) throw createError(404, 'This change is not in the plan')

  const slots = await findNewTimes({
    ...search,
    booking: await getAppointment(change.appointmentId),
    away: absence && {
      practitionerId: absence.practitionerId,
      from: absence.fromDate,
      to: absence.toDate,
    },
    taken: listTakenTimes(changes.filter((other) => other !== change)),
  })
  return { change, slots }
}

export async function findChangeSlots(planId: number, changeId: number, search: Search) {
  const { slots } = await findTimesForChange(await findPlan(planId), changeId, search)
  return slots
}

export async function editChange(
  userId: number,
  planId: number,
  changeId: number,
  { practitionerId, startsAt }: EditChangeDto,
) {
  await sequelize.transaction(async (transaction) => {
    const plan = await lockPlan(planId, 'open', transaction)
    const { date } = clinicDay(startsAt)
    const { change, slots } = await findTimesForChange(plan, changeId, { from: date, to: date })

    const isPossible = slots.some(
      (slot) => slot.practitioner.id === practitionerId && slot.startsAt === startsAt.toISOString(),
    )
    if (!isPossible) throw createError(409, 'This patient cannot be moved to that time')

    await change.update(
      { toPractitionerId: practitionerId, toStartsAt: startsAt, reason: 'Chosen by hand' },
      { transaction },
    )
    await recordActivity(userId, 'plan.change_edited', { planId, changeId }, transaction)
  })
  return getPlan(planId)
}
