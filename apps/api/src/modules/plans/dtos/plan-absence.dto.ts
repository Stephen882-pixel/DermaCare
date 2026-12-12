import { z } from 'zod'
import { clinicToday } from '../../../shared/clinic-time.ts'
import { isShortRange, shortRangeError } from '../../../shared/dtos/date-range.dto.ts'
import { absenceReasons } from '../../practitioners/index.ts'

export const planAbsenceDto = z
  .object({
    from: z.iso.date().refine((date) => date >= clinicToday(), 'Choose today or a later date'),
    to: z.iso.date(),
    reason: z.enum(absenceReasons),
  })
  .refine(isShortRange, shortRangeError)

export type PlanAbsenceDto = z.infer<typeof planAbsenceDto>
