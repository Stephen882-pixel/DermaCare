const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' })

export function clinicToday() {
  return dateFormat.format(new Date())
}
