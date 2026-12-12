import { addDays, clinicDay, clinicInstant, clinicToday } from '../src/shared/clinic-time.ts'

export function next(isoWeekday: number) {
  let date = addDays(clinicToday(), 1)
  while (clinicDay(clinicInstant(date, '00:00')).isoWeekday !== isoWeekday) date = addDays(date, 1)
  return date
}

export const at = (date: string, time: string) => `${date}T${time}:00+03:00`
