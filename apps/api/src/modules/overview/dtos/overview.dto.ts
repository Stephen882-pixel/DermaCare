export type NumbersDto = {
  patientsSeen: number
  averageWaitMinutes: number | null
  missed: number
  collected: number
}

export type MissedBookingDto = {
  appointmentId: number
  startsAt: string
  patient: { id: number; name: string; phone: string }
  practitioner: { id: number; name: string }
  service: { id: number; name: string }
}

export type OverviewDto = {
  days: (NumbersDto & { date: string })[]
  practitioners: (NumbersDto & { id: number; name: string })[]
  missedWithoutNewBooking: MissedBookingDto[]
}
