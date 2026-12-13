import type { CourseDto, CoursePlanDto } from '@dermacare/shared'
import { bookCourseDto } from './book-course.dto.ts'
import type { CoursePlan } from '../models/course-plan.model.ts'

export const bookCoursePlanDto = bookCourseDto.pick({ startTimes: true })

export function toCoursePlanDto(plan: CoursePlan, course: CourseDto | null): CoursePlanDto {
  const { id, patient, practitioner, service, firstSessionAt, sessions, gapWeeks } = plan
  return {
    id,
    patient: { id: patient.id, name: patient.name },
    practitioner: { id: practitioner.id, name: practitioner.name },
    service: { id: service.id, name: service.name, price: service.price },
    firstSessionAt: firstSessionAt.toISOString(),
    sessions,
    gapWeeks,
    course,
  }
}
