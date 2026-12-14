import type { AbsenceReason } from './practitioner.ts'

export const undoMinutes = 10

export type PlanStatus = 'open' | 'done' | 'cancelled' | 'outdated' | 'undone'

export type PlanTimeDto = {
  practitioner: { id: number; name: string }
  startsAt: string
}

export type PlanChangeDto = {
  id: number
  appointmentId: number
  patient: { id: number; name: string; phone: string }
  service: { id: number; name: string }
  onlyWithPractitioner: boolean
  from: PlanTimeDto
  to: PlanTimeDto | null
  reason: string
  message: string | null
  undoMessage: string | null
}

export type PlanDto = {
  id: number
  kind: 'absence' | 'move'
  status: PlanStatus
  createdAt: string
  approvedAt: string | null
  absence: {
    practitionerId: number
    from: string
    to: string
    reason: AbsenceReason
  } | null
  changes: PlanChangeDto[]
}
