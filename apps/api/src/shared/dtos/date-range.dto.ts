import { addDays } from '../clinic-time.ts'

const maxDays = 31

export function isShortRange({ from, to }: { from: string; to: string }) {
  return to >= from && to < addDays(from, maxDays)
}

export const shortRangeError = {
  path: ['to'],
  message: `Choose a date from 0 to ${maxDays - 1} days after "from"`,
}
