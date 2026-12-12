import { z } from 'zod'
import { futureTime } from '../../../shared/dtos/future-time.dto.ts'
import { maxSessions, previewCourseDto } from './preview-course.dto.ts'

export const bookCourseDto = previewCourseDto
  .pick({ patientId: true, practitionerId: true, serviceId: true })
  .extend({ startTimes: z.array(futureTime).min(2).max(maxSessions) })

export type BookCourseDto = z.infer<typeof bookCourseDto>
