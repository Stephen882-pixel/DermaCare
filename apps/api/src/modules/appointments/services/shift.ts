import { clinicDay, clinicInstant } from '../../../shared/clinic-time.ts'
import type { WorkingHoursDto } from '../../practitioners/index.ts'

export function findShift(workingHours: WorkingHoursDto[], date: string) {
  const { isoWeekday } = clinicDay(clinicInstant(date, '00:00'))
  const hours = workingHours.find((entry) => entry.isoWeekday === isoWeekday)

  return (
    hours && {
      startsAt: clinicInstant(date, hours.startsAt),
      endsAt: clinicInstant(date, hours.endsAt),
    }
  )
}
