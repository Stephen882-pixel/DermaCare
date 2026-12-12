import { z } from 'zod'
import { futureTime } from '../../../shared/dtos/future-time.dto.ts'

export const createAppointmentDto = z.object({
  patientId: z.int32().positive(),
  practitionerId: z.int32().positive(),
  serviceId: z.int32().positive(),
  startsAt: futureTime,
  onlyWithPractitioner: z.boolean().optional(),
})

export type CreateAppointmentDto = z.infer<typeof createAppointmentDto>
