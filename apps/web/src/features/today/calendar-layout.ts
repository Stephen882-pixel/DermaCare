import {
  addMinutes,
  clinicInstant,
  findShift,
  type AppointmentDto,
  type PractitionerDto,
} from '@dermacare/shared'

const rowHeight = 46
const rowMinutes = 30

export type CalendarRange = { startsAt: Date; endsAt: Date }

const minutesBetween = (from: Date, to: Date) => (to.getTime() - from.getTime()) / (60 * 1000)
const toPixels = (minutes: number) => (minutes / rowMinutes) * rowHeight

export function findRange(
  date: string,
  practitioners: PractitionerDto[],
  appointments: AppointmentDto[],
): CalendarRange | null {
  const shifts = practitioners.flatMap((practitioner) => findShift(practitioner, date) ?? [])
  const starts = [...shifts, ...appointments].map(({ startsAt }) => new Date(startsAt).getTime())
  const ends = [...shifts, ...appointments].map(({ endsAt }) => new Date(endsAt).getTime())
  if (starts.length === 0) return null

  const midnight = clinicInstant(date, '00:00')
  const firstHour = Math.floor(minutesBetween(midnight, new Date(Math.min(...starts))) / 60)
  const lastHour = Math.ceil(minutesBetween(midnight, new Date(Math.max(...ends))) / 60)
  return {
    startsAt: addMinutes(midnight, firstHour * 60),
    endsAt: addMinutes(midnight, lastHour * 60),
  }
}

export function listRows({ startsAt, endsAt }: CalendarRange) {
  const count = minutesBetween(startsAt, endsAt) / rowMinutes
  return Array.from({ length: count }, (_, index) => addMinutes(startsAt, index * rowMinutes))
}

export function place(range: CalendarRange, startsAt: Date, endsAt: Date) {
  return {
    top: toPixels(minutesBetween(range.startsAt, startsAt)),
    height: toPixels(minutesBetween(startsAt, endsAt)),
  }
}
