import { z } from 'zod'
import { isShortRange, shortRangeError } from '../../../shared/dtos/date-range.dto.ts'

export const getOverviewDto = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine(isShortRange, shortRangeError)

export type GetOverviewDto = z.infer<typeof getOverviewDto>
