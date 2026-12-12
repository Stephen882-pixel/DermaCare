import { formatClinicTime } from '../../../shared/clinic-time.ts'

type Booking = { patientName: string; practitionerName: string; startsAt: Date }

export function writeBooked({ patientName, practitionerName, startsAt }: Booking) {
  return `DermaCare: ${patientName} is booked with ${practitionerName} on ${formatClinicTime(startsAt)}.`
}

export function writeMoved({ patientName, practitionerName, startsAt }: Booking) {
  return `DermaCare: the booking of ${patientName} has changed. It is now on ${formatClinicTime(startsAt)} with ${practitionerName}.`
}

export function writeCancelled({ patientName, startsAt }: Booking) {
  return `DermaCare: the booking of ${patientName} on ${formatClinicTime(startsAt)} is cancelled.`
}

export function writeCorrection({ patientName, practitionerName, startsAt }: Booking) {
  return `DermaCare: please ignore our last message. The booking of ${patientName} stays on ${formatClinicTime(startsAt)} with ${practitionerName}.`
}
