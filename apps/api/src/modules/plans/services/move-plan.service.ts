import { clinicInstant, formatClinicTime } from '@dermacare/shared'
import createError from 'http-errors'
import type { CreationAttributes } from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { getAppointment } from '../../appointments/index.ts'
import type { PlanChange } from '../models/plan-change.model.ts'
import { findNewTimes, type TakenTime } from './new-times.ts'
import { getPlan, savePlan } from './plan.service.ts'

type Move = { appointmentId: number; practitionerId?: number; date: string; time: string }

async function findSlot({ appointmentId, date, time, ...move }: Move, taken: TakenTime[]) {
  const booking = await getAppointment(appointmentId)
  const { patient, practitioner, status } = booking
  if (status !== 'booked') {
    throw createError(409, `The booking of ${patient.name} can no longer be moved`)
  }

  const practitionerId = move.practitionerId ?? practitioner.id
  if (booking.onlyWithPractitioner && practitionerId !== practitioner.id) {
    throw createError(409, `${patient.name} only wants to see ${practitioner.name}`)
  }

  const startsAt = clinicInstant(date, time)
  if (practitionerId === practitioner.id && startsAt.toISOString() === booking.startsAt) {
    throw createError(409, `${patient.name} already has this time`)
  }

  const slots = await findNewTimes({ booking, taken, practitionerId, from: date, to: date })
  const slot = slots.find((free) => free.startsAt === startsAt.toISOString())
  if (!slot) {
    const when = formatClinicTime(startsAt)
    throw createError(409, `${patient.name} cannot be moved to ${when}, it is not a free time`)
  }
  return { booking, slot }
}

export async function planMove(userId: number, moves: Move[]) {
  const taken: TakenTime[] = []
  const changes: CreationAttributes<PlanChange>[] = []

  for (const move of moves) {
    const { booking, slot } = await findSlot(move, taken)
    taken.push({ ...slot, practitionerId: slot.practitioner.id, patientId: booking.patient.id })
    changes.push({
      appointmentId: booking.id,
      fromPractitionerId: booking.practitioner.id,
      fromStartsAt: new Date(booking.startsAt),
      toPractitionerId: slot.practitioner.id,
      toStartsAt: new Date(slot.startsAt),
      reason: 'Asked for at the front desk',
    })
  }

  const planId = await sequelize.transaction((transaction) =>
    savePlan(userId, { kind: 'move' }, changes, transaction),
  )
  return getPlan(planId)
}
