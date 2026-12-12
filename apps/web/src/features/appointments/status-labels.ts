import type { AppointmentStatus } from '@dermacare/shared'

export const statusLabels: Record<AppointmentStatus, string> = {
  booked: 'Booked',
  waiting: 'Waiting',
  with_doctor: 'In the room',
  to_pay: 'To pay',
  done: 'Done',
  missed: 'Did not arrive',
  cancelled: 'Cancelled',
}
