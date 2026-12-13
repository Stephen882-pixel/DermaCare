import type { AppointmentDto, AppointmentStatus } from '@dermacare/shared'

const closedStatuses: AppointmentStatus[] = ['to_pay', 'done', 'missed', 'cancelled']

export function splitBookings(appointments: AppointmentDto[], now: Date) {
  const isUpcoming = ({ endsAt, status }: AppointmentDto) =>
    new Date(endsAt) > now && !closedStatuses.includes(status)
  return {
    upcoming: appointments.filter(isUpcoming),
    visits: appointments.filter((visit) => !isUpcoming(visit)).toReversed(),
  }
}
