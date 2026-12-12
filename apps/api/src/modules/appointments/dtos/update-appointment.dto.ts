import type { z } from 'zod'
import { createAppointmentDto } from './create-appointment.dto.ts'

export const updateAppointmentDto = createAppointmentDto
  .pick({ startsAt: true, practitionerId: true, onlyWithPractitioner: true })
  .partial()

export type UpdateAppointmentDto = z.infer<typeof updateAppointmentDto>
