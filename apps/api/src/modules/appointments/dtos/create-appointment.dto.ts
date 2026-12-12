import { z } from 'zod'

export const createAppointmentDto = z.object({
  patientId: z.int32().positive(),
  practitionerId: z.int32().positive(),
  serviceId: z.int32().positive(),
  startsAt: z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .refine((startsAt) => startsAt > new Date(), 'Choose a time in the future'),
  onlyWithPractitioner: z.boolean().optional(),
})

export type CreateAppointmentDto = z.infer<typeof createAppointmentDto>
