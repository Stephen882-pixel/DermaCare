import type { AppointmentDto } from '@dermacare/shared'
import type { Appointment } from '../models/appointment.model.ts'

export function toAppointmentDto(appointment: Appointment): AppointmentDto {
  const { id, courseId, startsAt, endsAt, status, onlyWithPractitioner, checkedInAt, calledInAt } =
    appointment
  const { patient, practitioner, service } = appointment

  return {
    id,
    courseId,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    status,
    onlyWithPractitioner,
    checkedInAt: checkedInAt?.toISOString() ?? null,
    calledInAt: calledInAt?.toISOString() ?? null,
    patient: { id: patient.id, name: patient.name, phone: patient.phone },
    practitioner: { id: practitioner.id, name: practitioner.name },
    service: { id: service.id, name: service.name },
  }
}
