import { z } from 'zod'
import { addDays } from '../../../shared/clinic-time.ts'
import { idFromText } from '../../../shared/dtos/id-param.dto.ts'

const maxDays = 31
const time = z.iso.time({ precision: -1 })

export const findSlotsDto = z
  .object({
    serviceId: idFromText,
    practitionerId: idFromText.optional(),
    patientId: idFromText.optional(),
    from: z.iso.date(),
    to: z.iso.date(),
    isoWeekday: z.coerce.number().pipe(z.int().min(1).max(7)).optional(),
    after: time.optional(),
    before: time.optional(),
  })
  .refine(({ from, to }) => to >= from && to < addDays(from, maxDays), {
    path: ['to'],
    message: `Choose a date from 0 to ${maxDays - 1} days after "from"`,
  })

export type FindSlotsDto = z.infer<typeof findSlotsDto>
