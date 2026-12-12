import type { z } from 'zod'
import { createAppointmentDto } from './create-appointment.dto.ts'

export const addWalkInDto = createAppointmentDto
  .pick({ patientId: true, serviceId: true, practitionerId: true })
  .partial({ practitionerId: true })

export type AddWalkInDto = z.infer<typeof addWalkInDto>
