import { z } from 'zod'

const id = z.coerce.number().pipe(z.int32().positive())

export const listAppointmentsDto = z
  .object({
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    patientId: id.optional(),
    practitionerId: id.optional(),
  })
  .refine(({ from, to, patientId }) => patientId || (from && to), {
    path: ['from'],
    message: 'Give a from and to date, or a patientId',
  })

export type ListAppointmentsDto = z.infer<typeof listAppointmentsDto>
