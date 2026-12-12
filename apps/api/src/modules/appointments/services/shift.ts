import { clinicDay, clinicInstant } from '../../../shared/clinic-time.ts'
import type { PractitionerDto } from '../../practitioners/index.ts'

type Availability = Pick<PractitionerDto, 'workingHours' | 'absences'>

export function findShift({ workingHours, absences }: Availability, date: string) {
  if (absences.some(({ from, to }) => from <= date && date <= to)) return undefined

  const { isoWeekday } = clinicDay(clinicInstant(date, '00:00'))
  const hours = workingHours.find((entry) => entry.isoWeekday === isoWeekday)

  return (
    hours && {
      startsAt: clinicInstant(date, hours.startsAt),
      endsAt: clinicInstant(date, hours.endsAt),
    }
  )
}
