import { addDays, addMinutes, clinicDay, clinicInstant } from '../../../shared/clinic-time.ts'
import { listPractitioners } from '../../practitioners/index.ts'
import type { FindSlotsDto } from '../dtos/find-slots.dto.ts'
import type { SlotDto } from '../dtos/slot.dto.ts'
import { findBusyTimes } from '../repositories/appointment.repository.ts'
import { findShift } from './shift.ts'

const stepMinutes = 15

type Period = { startsAt: Date; endsAt: Date }

function listDates({ from, to, isoWeekday }: FindSlotsDto) {
  const dates: string[] = []
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const weekday = clinicDay(clinicInstant(date, '00:00')).isoWeekday
    if (!isoWeekday || weekday === isoWeekday) dates.push(date)
  }
  return dates
}

function divideShift(shift: Period, durationMinutes: number) {
  const periods: Period[] = []
  let startsAt = shift.startsAt
  while (addMinutes(startsAt, durationMinutes) <= shift.endsAt) {
    periods.push({ startsAt, endsAt: addMinutes(startsAt, durationMinutes) })
    startsAt = addMinutes(startsAt, stepMinutes)
  }
  return periods
}

function overlaps(a: Period, b: Period) {
  return a.startsAt < b.endsAt && b.startsAt < a.endsAt
}

type SlotQuery = FindSlotsDto & { ignoredAppointmentId?: number }

export async function findSlots(query: SlotQuery): Promise<SlotDto[]> {
  const {
    serviceId,
    practitionerId,
    patientId,
    from,
    to,
    after = '00:00',
    before = '23:59',
  } = query
  const now = new Date()

  const practitioners = await listPractitioners()
  const busyTimes = await findBusyTimes(
    clinicInstant(from, '00:00'),
    clinicInstant(addDays(to, 1), '00:00'),
  )

  const slots = listDates(query).flatMap((date) =>
    practitioners.flatMap((practitioner) => {
      const { id, name, services } = practitioner
      const service = services.find((offered) => offered.id === serviceId)
      const shift = findShift(practitioner, date)
      if (!service || !shift || (practitionerId && practitionerId !== id)) return []

      const busy = busyTimes.filter(
        (booking) =>
          booking.id !== query.ignoredAppointmentId &&
          (booking.practitionerId === id || booking.patientId === patientId),
      )
      return divideShift(shift, service.durationMinutes)
        .filter(({ startsAt }) => startsAt > now && startsAt >= clinicInstant(date, after))
        .filter(({ endsAt }) => endsAt <= clinicInstant(date, before))
        .filter((period) => !busy.some((booking) => overlaps(period, booking)))
        .map(({ startsAt, endsAt }) => ({
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
          practitioner: { id, name },
        }))
    }),
  )

  return slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}
