import type { AppointmentDto } from '../../appointments/index.ts'
import type { Course } from '../models/course.model.ts'

export type CourseDto = {
  id: number
  patient: { id: number; name: string }
  service: { id: number; name: string }
  sessions: AppointmentDto[]
}

export function toCourseDto({ id, patient, service }: Course, sessions: AppointmentDto[]) {
  return {
    id,
    patient: { id: patient.id, name: patient.name },
    service: { id: service.id, name: service.name },
    sessions,
  } satisfies CourseDto
}
