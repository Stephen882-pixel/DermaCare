import { z } from 'zod'
import { addDays, clinicToday } from '../../../shared/clinic-time.ts'
import { absenceReasons } from '../../practitioners/index.ts'

const maxDays = 31

export const planAbsenceDto = z
  .object({
    from: z.iso.date().refine((date) => date >= clinicToday(), 'Choose today or a later date'),
    to: z.iso.date(),
    reason: z.enum(absenceReasons),
  })
  .refine(({ from, to }) => to >= from && to < addDays(from, maxDays), {
    path: ['to'],
    message: `Choose a date from 0 to ${maxDays - 1} days after "from"`,
  })

export type PlanAbsenceDto = z.infer<typeof planAbsenceDto>
