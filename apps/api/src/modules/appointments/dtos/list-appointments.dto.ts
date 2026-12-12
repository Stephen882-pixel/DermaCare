import { z } from 'zod'
import { idFromText } from '../../../shared/dtos/id-param.dto.ts'

export const listAppointmentsDto = z
  .object({
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    patientId: idFromText.optional(),
    practitionerId: idFromText.optional(),
  })
  .refine(({ from, to, patientId }) => patientId || (from && to), {
    path: ['from'],
    message: 'Give a from and to date, or a patientId',
  })

export type ListAppointmentsDto = z.infer<typeof listAppointmentsDto>
