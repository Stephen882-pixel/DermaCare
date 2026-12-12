import createError from 'http-errors'
import { ExclusionConstraintError, type Transaction } from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { recordActivity, type ActivityAction } from '../../activity/index.ts'
import { toAppointmentDto } from '../dtos/appointment.dto.ts'
import type { Appointment, AppointmentStatus } from '../models/appointment.model.ts'
import * as appointmentRepository from '../repositories/appointment.repository.ts'

export async function lockAppointment(
  id: number,
  allowed: AppointmentStatus[],
  transaction: Transaction,
) {
  const appointment = await appointmentRepository.lockAppointment(id, transaction)
  if (!appointment) throw createError(404, 'Booking not found')

  if (!allowed.includes(appointment.status)) {
    const status = appointment.status.replace('_', ' ')
    throw createError(409, `This is not possible, because the status of the booking is "${status}"`)
  }
  return appointment
}

export async function saveBooking(save: (transaction: Transaction) => Promise<Appointment>) {
  try {
    return await sequelize.transaction(async (transaction) => {
      const appointment = await save(transaction)
      return toAppointmentDto(await appointmentRepository.loadDetails(appointment, transaction))
    })
  } catch (error) {
    if (!(error instanceof ExclusionConstraintError)) throw error

    const isPatient = error.constraint === 'appointments_patient_overlap'
    const who = isPatient ? 'The patient' : 'The practitioner'
    throw createError(409, `${who} already has a booking at that time`)
  }
}

export function changeStatus(
  userId: number,
  id: number,
  from: AppointmentStatus,
  action: ActivityAction,
  decide: (appointment: Appointment) => Partial<Appointment>,
) {
  return saveBooking(async (transaction) => {
    const appointment = await lockAppointment(id, [from], transaction)
    await appointment.update(decide(appointment), { transaction })
    await recordActivity(userId, action, { appointmentId: id }, transaction)
    return appointment
  })
}
