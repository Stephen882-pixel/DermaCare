import { z } from 'zod'
import { isShortRange, shortRangeError } from '../../../shared/dtos/date-range.dto.ts'
import { idFromText } from '../../../shared/dtos/id-param.dto.ts'

const time = z.iso.time({ precision: -1 })

export const findChangeSlotsDto = z
  .object({
    practitionerId: idFromText.optional(),
    from: z.iso.date(),
    to: z.iso.date(),
    after: time.optional(),
    before: time.optional(),
  })
  .refine(isShortRange, shortRangeError)

export type FindChangeSlotsDto = z.infer<typeof findChangeSlotsDto>
