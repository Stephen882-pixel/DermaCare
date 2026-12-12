import { z } from 'zod'
import { isShortRange, shortRangeError } from '../../../shared/dtos/date-range.dto.ts'
import { idFromText } from '../../../shared/dtos/id-param.dto.ts'

const time = z.iso.time({ precision: -1 })

export const findSlotsDto = z
  .object({
    serviceId: idFromText,
    practitionerId: idFromText.optional(),
    patientId: idFromText.optional(),
    ignoredAppointmentId: idFromText.optional(),
    from: z.iso.date(),
    to: z.iso.date(),
    isoWeekday: z.coerce.number().pipe(z.int().min(1).max(7)).optional(),
    after: time.optional(),
    before: time.optional(),
  })
  .refine(isShortRange, shortRangeError)

export type FindSlotsDto = z.infer<typeof findSlotsDto>
