import createError from 'http-errors'
import type { Transaction } from 'sequelize'
import { addDays, addMinutes, clinicDay, clinicInstant } from '../../../shared/clinic-time.ts'
import { recordActivity } from '../../activity/index.ts'
import { getPatient } from '../../patients/index.ts'
import { getPractitioner, lockPractitioner } from '../../practitioners/index.ts'
import { toAppointmentDto } from '../dtos/appointment.dto.ts'
import type { CreateAppointmentDto } from '../dtos/create-appointment.dto.ts'
import type { ListAppointmentsDto } from '../dtos/list-appointments.dto.ts'
import type { UpdateAppointmentDto } from '../dtos/update-appointment.dto.ts'
import type { Appointment, AppointmentStatus } from '../models/appointment.model.ts'
import * as appointmentRepository from '../repositories/appointment.repository.ts'
import { changeStatus, lockAppointment, saveBooking } from './save-booking.ts'
import { findShift } from './shift.ts'

type Booking = Pick<Appointment, 'practitionerId' | 'serviceId' | 'startsAt'>

async function findEnd(booking: Booking, transaction: Transaction) {
  const { practitionerId, serviceId, startsAt } = booking
  await lockPractitioner(practitionerId, transaction)
  const practitioner = await getPractitioner(practitionerId, transaction)

  const service = practitioner.services.find(({ id }) => id === serviceId)
  if (!service) throw createError(400, `${practitioner.name} does not offer this service`)

  const endsAt = addMinutes(startsAt, service.durationMinutes)
  const shift = findShift(practitioner, clinicDay(startsAt).date)
  if (!shift || startsAt < shift.startsAt || endsAt > shift.endsAt) {
    throw createError(400, `${practitioner.name} is not working at that time`)
  }
  return endsAt
}

type AppointmentFilter = ListAppointmentsDto & { courseId?: number; status?: AppointmentStatus }

export async function listAppointments(
  { from, to, ...columns }: AppointmentFilter,
  transaction?: Transaction,
) {
  const appointments = await appointmentRepository.findAppointments(
    {
      ...columns,
      startsFrom: from ? clinicInstant(from, '00:00') : undefined,
      startsBefore: to ? clinicInstant(addDays(to, 1), '00:00') : undefined,
    },
    transaction,
  )
  return appointments.map(toAppointmentDto)
}

export async function getAppointment(id: number) {
  const appointment = await appointmentRepository.findAppointmentById(id)
  if (!appointment) throw createError(404, 'Booking not found')
  return toAppointmentDto(appointment)
}

export async function createBooking(
  userId: number,
  data: CreateAppointmentDto & { courseId?: number },
  transaction: Transaction,
) {
  const endsAt = await findEnd(data, transaction)
  const appointment = await appointmentRepository.createAppointment(
    { ...data, endsAt },
    transaction,
  )
  const details = { appointmentId: appointment.id }
  await recordActivity(userId, 'appointment.booked', details, transaction)
  return appointment
}

export async function bookAppointment(userId: number, data: CreateAppointmentDto) {
  await getPatient(data.patientId)
  return saveBooking((transaction) => createBooking(userId, data, transaction))
}

export async function changeBooking(
  userId: number,
  id: number,
  changes: UpdateAppointmentDto,
  transaction: Transaction,
) {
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
  const endsAt = isMoved ? await findEnd({ ...after, serviceId }, transaction) : appointment.endsAt

  await appointment.update({ ...after, endsAt, status: 'booked' }, { transaction })
  const details = { appointmentId: id, before, after }
  await recordActivity(userId, 'appointment.updated', details, transaction)
  return appointment
}

export function updateAppointment(userId: number, id: number, changes: UpdateAppointmentDto) {
  return saveBooking((transaction) => changeBooking(userId, id, changes, transaction))
}

export function cancelAppointment(userId: number, id: number) {
  return changeStatus(userId, id, 'booked', 'appointment.cancelled', () => ({
    status: 'cancelled',
  }))
}
