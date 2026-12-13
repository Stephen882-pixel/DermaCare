import { addDays, formatShortDate, type OverviewDto } from '@dermacare/shared'

export type Day = OverviewDto['days'][number]

export function nameWeek(monday: string, thisMonday: string) {
  if (monday === thisMonday) return 'This week'
  if (monday === addDays(thisMonday, -7)) return 'Last week'
  return `Week of ${formatShortDate(monday)}`
}

export function listOpenDays(days: Day[]) {
  const sunday = days.at(-1)
  const isQuiet = sunday && !sunday.patientsSeen && !sunday.missed && !sunday.collected
  return isQuiet ? days.slice(0, -1) : days
}
