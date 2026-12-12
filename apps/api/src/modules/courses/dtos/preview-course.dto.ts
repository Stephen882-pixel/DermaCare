import { z } from 'zod'
import { futureTime } from '../../../shared/dtos/future-time.dto.ts'

export const maxSessions = 12

export const previewCourseDto = z.object({
  patientId: z.int32().positive(),
  practitionerId: z.int32().positive(),
  serviceId: z.int32().positive(),
  firstSessionAt: futureTime,
  sessions: z.int().min(2).max(maxSessions),
  gapWeeks: z.int().min(1).max(12).optional(),
})

export type PreviewCourseDto = z.infer<typeof previewCourseDto>
