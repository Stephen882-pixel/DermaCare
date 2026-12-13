import type { AppointmentDto } from './appointment.ts'

export type NumbersDto = {
  patientsSeen: number
  averageWaitMinutes: number | null
  missed: number
  collected: number
}

export type OverviewDto = {
  total: NumbersDto
  days: (NumbersDto & { date: string })[]
  practitioners: (NumbersDto & { id: number; name: string })[]
  missedWithoutNewBooking: AppointmentDto[]
}
