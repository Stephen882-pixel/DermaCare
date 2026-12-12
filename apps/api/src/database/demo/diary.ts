import { addMinutes } from '../../shared/clinic-time.ts'
import type { AppointmentStatus } from '../../modules/appointments/models/appointment.model.ts'
import type { Service } from '../../modules/practitioners/models/service.model.ts'

export type DemoBooking = {
  patientId: number
  practitionerId: number
  service: Service
  startsAt: Date
  status: AppointmentStatus
  onlyWithPractitioner?: boolean
  checkedInAt?: Date
  calledInAt?: Date
  courseId?: number
  payment?: 'full' | 'none' | number
}

const endOf = ({ startsAt, service }: DemoBooking) => addMinutes(startsAt, service.durationMinutes)

export class Diary {
  bookings: DemoBooking[] = []

  isFree(booking: DemoBooking) {
    return !this.bookings.some(
      (other) =>
        (other.practitionerId === booking.practitionerId ||
          other.patientId === booking.patientId) &&
        other.startsAt < endOf(booking) &&
        booking.startsAt < endOf(other),
    )
  }

  add(booking: DemoBooking) {
    if (!this.isFree(booking)) throw new Error(`Demo bookings overlap: ${booking.startsAt}`)
    this.bookings.push(booking)
  }

  addIfFree(booking: DemoBooking) {
    if (this.isFree(booking)) this.bookings.push(booking)
  }
}
