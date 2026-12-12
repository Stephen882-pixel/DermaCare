import { clinicDay, clinicInstant } from './clinic-time.ts'
import type { PractitionerDto } from './practitioner.ts'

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
