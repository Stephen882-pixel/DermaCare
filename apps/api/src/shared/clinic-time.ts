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
