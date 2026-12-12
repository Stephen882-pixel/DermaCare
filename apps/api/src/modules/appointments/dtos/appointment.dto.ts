import type { Appointment, AppointmentStatus } from '../models/appointment.model.ts'

export type AppointmentDto = {
  id: number
  courseId: number | null
  startsAt: string
  endsAt: string
  status: AppointmentStatus
  onlyWithPractitioner: boolean
  checkedInAt: string | null
  calledInAt: string | null
  patient: { id: number; name: string; phone: string }
  practitioner: { id: number; name: string }
  service: { id: number; name: string }
}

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
