import type { AppointmentDto } from '@dermacare/shared'

export type WaitingPatient = { appointment: AppointmentDto; arrivedAt: Date; minutes: number }

export function listWaiting(appointments: AppointmentDto[], now: Date): WaitingPatient[] {
  return appointments
    .flatMap((appointment) => {
      if (appointment.status !== 'waiting' || !appointment.checkedInAt) return []
      const arrivedAt = new Date(appointment.checkedInAt)
      const minutes = Math.max(0, Math.floor((now.getTime() - arrivedAt.getTime()) / (60 * 1000)))
      return { appointment, arrivedAt, minutes }
    })
    .sort((a, b) => a.arrivedAt.getTime() - b.arrivedAt.getTime())
}
