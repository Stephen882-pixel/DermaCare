import type { AbsenceReason, Practitioner } from '../../practitioners/index.ts'
import type { PlanChange } from '../models/plan-change.model.ts'
import type { Plan, PlanStatus } from '../models/plan.model.ts'

type TimeDto = {
  practitioner: { id: number; name: string }
  startsAt: string
}

export type PlanChangeDto = {
  id: number
  appointmentId: number
  patient: { id: number; name: string }
  service: { id: number; name: string }
  onlyWithPractitioner: boolean
  from: TimeDto
  to: TimeDto | null
  reason: string
}

export type PlanDto = {
  id: number
  kind: Plan['kind']
  status: PlanStatus
  createdAt: string
  approvedAt: string | null
  absence: {
    practitionerId: number
    from: string
    to: string
    reason: AbsenceReason
  }
  changes: PlanChangeDto[]
}

function toTimeDto({ id, name }: Practitioner, startsAt: Date): TimeDto {
  return { practitioner: { id, name }, startsAt: startsAt.toISOString() }
}

function toPlanChangeDto(change: PlanChange): PlanChangeDto {
  const { id, appointment, fromPractitioner, fromStartsAt, toPractitioner, toStartsAt } = change
  const { patient, service, onlyWithPractitioner } = appointment

  return {
    id,
    appointmentId: appointment.id,
    patient: { id: patient.id, name: patient.name },
    service: { id: service.id, name: service.name },
    onlyWithPractitioner,
    from: toTimeDto(fromPractitioner, fromStartsAt),
    to: toPractitioner && toStartsAt ? toTimeDto(toPractitioner, toStartsAt) : null,
    reason: change.reason,
  }
}

export function toPlanDto(plan: Plan): PlanDto {
  const { id, kind, status, createdAt, approvedAt, absence, changes } = plan
  return {
    id,
    kind,
    status,
    createdAt: createdAt.toISOString(),
    approvedAt: approvedAt?.toISOString() ?? null,
    absence: {
      practitionerId: absence.practitionerId,
      from: absence.fromDate,
      to: absence.toDate,
      reason: absence.reason,
    },
    changes: changes.map(toPlanChangeDto),
  }
}
