export type AbsenceReason = 'sick' | 'leave'

export type ServiceDto = {
  id: number
  name: string
  durationMinutes: number
  price: number
  minGapDays: number | null
  isInsured: boolean
}

export type WorkingHoursDto = {
  isoWeekday: number
  startsAt: string
  endsAt: string
}

export type AbsenceDto = {
  from: string
  to: string
  reason: AbsenceReason
}

export type PractitionerDto = {
  id: number
  name: string
  role: string
  services: ServiceDto[]
  workingHours: WorkingHoursDto[]
  absences: AbsenceDto[]
}
