import { z } from 'zod'

export { isShortRange, shortRangeError } from '../../../shared/dtos/date-range.dto.ts'

export const period = {
  from: z.iso.date().describe('First day, as YYYY-MM-DD'),
  to: z.iso
    .date()
    .describe('Last day, as YYYY-MM-DD, at most 30 days later. Same as "from" for one day'),
}
