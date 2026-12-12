import type { AppointmentDto, CourseDto } from '@dermacare/shared'
import type { Course } from '../models/course.model.ts'

export function toCourseDto(
  { id, patient, service }: Course,
  sessions: AppointmentDto[],
): CourseDto {
  return {
    id,
    patient: { id: patient.id, name: patient.name },
    service: { id: service.id, name: service.name },
    sessions,
  }
}
