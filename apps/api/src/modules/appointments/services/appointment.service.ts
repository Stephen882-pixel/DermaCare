import createError from 'http-errors'
import { ExclusionConstraintError } from 'sequelize'
import { addDays, addMinutes, clinicDay, clinicInstant } from '../../../shared/clinic-time.ts'
import { getPatient } from '../../patients/index.ts'
import { getPractitioner } from '../../practitioners/index.ts'
import { toAppointmentDto } from '../dtos/appointment.dto.ts'
import type { CreateAppointmentDto } from '../dtos/create-appointment.dto.ts'
import type { ListAppointmentsDto } from '../dtos/list-appointments.dto.ts'
import * as appointmentRepository from '../repositories/appointment.repository.ts'
import { findShift } from './shift.ts'

function explainOverlap(error: unknown) {
  if (!(error instanceof ExclusionConstraintError)) return error

  const who =
    error.constraint === 'appointments_patient_overlap' ? 'The patient' : 'The practitioner'
  return createError(409, `${who} already has a booking at that time`)
}

export async function listAppointments({ from, to, ...ids }: ListAppointmentsDto) {
  const appointments = await appointmentRepository.findAppointments({
    ...ids,
    startsFrom: from ? clinicInstant(from, '00:00') : undefined,
    startsBefore: to ? clinicInstant(addDays(to, 1), '00:00') : undefined,
  })
  return appointments.map(toAppointmentDto)
}

export async function bookAppointment(data: CreateAppointmentDto) {
  await getPatient(data.patientId)
  const practitioner = await getPractitioner(data.practitionerId)

  const service = practitioner.services.find(({ id }) => id === data.serviceId)
  if (!service) throw createError(400, `${practitioner.name} does not offer this service`)

  const endsAt = addMinutes(data.startsAt, service.durationMinutes)
  const shift = findShift(practitioner.workingHours, clinicDay(data.startsAt).date)
  if (!shift || data.startsAt < shift.startsAt || endsAt > shift.endsAt) {
    throw createError(400, `${practitioner.name} is not working at that time`)
  }

  try {
    return toAppointmentDto(await appointmentRepository.createAppointment({ ...data, endsAt }))
  } catch (error) {
    throw explainOverlap(error)
  }
}
