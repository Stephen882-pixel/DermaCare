const offsetHours = 3

export function clinicDay(instant: Date) {
  const local = new Date(instant.getTime() + offsetHours * 60 * 60 * 1000)
  return { date: local.toISOString().slice(0, 10), isoWeekday: local.getUTCDay() || 7 }
}

export function clinicToday() {
  return clinicDay(new Date()).date
}

export function clinicInstant(date: string, time: string) {
  return new Date(`${date}T${time}:00+0${offsetHours}:00`)
}

export function addDays(date: string, days: number) {
  const result = new Date(date)
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}

export function findMonday(date: string) {
  return addDays(date, 1 - clinicDay(clinicInstant(date, '12:00')).isoWeekday)
}

export function addMinutes(instant: Date, minutes: number) {
  return new Date(instant.getTime() + minutes * 60 * 1000)
}

export function minutesIntoDay(instant: Date) {
  const midnight = clinicInstant(clinicDay(instant).date, '00:00')
  return (instant.getTime() - midnight.getTime()) / (60 * 1000)
}

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Nairobi',
  day: 'numeric',
  month: 'short',
})
const dateWithYearFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Nairobi',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const longDateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Nairobi',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})
const weekdayFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Nairobi',
  weekday: 'short',
})
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Nairobi',
  timeStyle: 'short',
})

export function formatShortDate(date: string) {
  return dayFormat.format(clinicInstant(date, '12:00'))
}

export function formatDateWithYear(instant: Date) {
  return dateWithYearFormat.format(instant)
}

export function formatWeekday(date: string) {
  return weekdayFormat.format(clinicInstant(date, '12:00'))
}

export function formatTime(instant: Date) {
  return timeFormat.format(instant)
}

export function formatClinicTime(instant: Date) {
  return `${dayFormat.format(instant)} at ${formatTime(instant)}`
}

export function formatLongDate(date: string) {
  return longDateFormat.format(clinicInstant(date, '12:00'))
}
