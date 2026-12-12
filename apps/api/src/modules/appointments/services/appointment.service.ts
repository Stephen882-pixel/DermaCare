import createError from 'http-errors'
import { ExclusionConstraintError, type Transaction } from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { addDays, addMinutes, clinicDay, clinicInstant } from '../../../shared/clinic-time.ts'
import { recordActivity } from '../../activity/index.ts'
import { getPatient } from '../../patients/index.ts'
import { getPractitioner } from '../../practitioners/index.ts'
import { toAppointmentDto } from '../dtos/appointment.dto.ts'
import type { CreateAppointmentDto } from '../dtos/create-appointment.dto.ts'
import type { ListAppointmentsDto } from '../dtos/list-appointments.dto.ts'
import type { UpdateAppointmentDto } from '../dtos/update-appointment.dto.ts'
import type { Appointment, AppointmentStatus } from '../models/appointment.model.ts'
import * as appointmentRepository from '../repositories/appointment.repository.ts'
import { findShift } from './shift.ts'

type Booking = Pick<Appointment, 'practitionerId' | 'serviceId' | 'startsAt'>

async function findEnd(booking: Booking, transaction: Transaction) {
  const { practitionerId, serviceId, startsAt } = booking
  const practitioner = await getPractitioner(practitionerId, transaction)

  const service = practitioner.services.find(({ id }) => id === serviceId)
  if (!service) throw createError(400, `${practitioner.name} does not offer this service`)

  const endsAt = addMinutes(startsAt, service.durationMinutes)
  const shift = findShift(practitioner.workingHours, clinicDay(startsAt).date)
  if (!shift || startsAt < shift.startsAt || endsAt > shift.endsAt) {
    throw createError(400, `${practitioner.name} is not working at that time`)
  }
  return endsAt
}

async function lockAppointment(id: number, allowed: AppointmentStatus[], transaction: Transaction) {
  const appointment = await appointmentRepository.lockAppointment(id, transaction)
  if (!appointment) throw createError(404, 'Booking not found')

  if (!allowed.includes(appointment.status)) {
    const status = appointment.status.replace('_', ' ')
    throw createError(409, `This is not possible, because the status of the booking is "${status}"`)
  }
  return appointment
}

async function saveBooking(save: (transaction: Transaction) => Promise<Appointment>) {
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

export async function listAppointments({ from, to, ...ids }: ListAppointmentsDto) {
  const appointments = await appointmentRepository.findAppointments({
    ...ids,
    startsFrom: from ? clinicInstant(from, '00:00') : undefined,
    startsBefore: to ? clinicInstant(addDays(to, 1), '00:00') : undefined,
  })
  return appointments.map(toAppointmentDto)
}

export async function bookAppointment(userId: number, data: CreateAppointmentDto) {
  await getPatient(data.patientId)

  return saveBooking(async (transaction) => {
    const endsAt = await findEnd(data, transaction)
    const appointment = await appointmentRepository.createAppointment(
      { ...data, endsAt },
      transaction,
    )
    const details = { appointmentId: appointment.id }
    await recordActivity(userId, 'appointment.booked', details, transaction)
    return appointment
  })
}

export function updateAppointment(userId: number, id: number, changes: UpdateAppointmentDto) {
  return saveBooking(async (transaction) => {
    const appointment = await lockAppointment(id, ['booked', 'missed'], transaction)
    const { practitionerId, serviceId, startsAt, onlyWithPractitioner } = appointment
    const before = { practitionerId, startsAt, onlyWithPractitioner }
    const after = { ...before, ...changes }

    if (appointment.status === 'missed' && !changes.startsAt) {
      throw createError(400, 'Choose a new time for a missed booking')
    }
    if (
      after.practitionerId !== practitionerId &&
      onlyWithPractitioner &&
      changes.onlyWithPractitioner === undefined
    ) {
      throw createError(409, 'This patient only wants to see the practitioner they are booked with')
    }

    const isMoved = changes.startsAt || changes.practitionerId
    const endsAt = isMoved
      ? await findEnd({ ...after, serviceId }, transaction)
      : appointment.endsAt

    await appointment.update({ ...after, endsAt, status: 'booked' }, { transaction })
    const details = { appointmentId: id, before, after }
    await recordActivity(userId, 'appointment.updated', details, transaction)
    return appointment
  })
}

export function cancelAppointment(userId: number, id: number) {
  return saveBooking(async (transaction) => {
    const appointment = await lockAppointment(id, ['booked'], transaction)
    await appointment.update({ status: 'cancelled' }, { transaction })
    await recordActivity(userId, 'appointment.cancelled', { appointmentId: id }, transaction)
    return appointment
  })
}
