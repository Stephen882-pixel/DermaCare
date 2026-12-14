import type { PlanChangeDto, PlanDto, PlanTimeDto } from '@dermacare/shared'
import { writeCorrection, writeMoved } from '../../messages/index.ts'
import type { Practitioner } from '../../practitioners/index.ts'
import type { PlanChange } from '../models/plan-change.model.ts'
import type { Plan } from '../models/plan.model.ts'

function toTimeDto({ id, name }: Practitioner, startsAt: Date): PlanTimeDto {
  return { practitioner: { id, name }, startsAt: startsAt.toISOString() }
}

function toBooking(patientName: string, { practitioner, startsAt }: PlanTimeDto) {
  return { patientName, practitionerName: practitioner.name, startsAt: new Date(startsAt) }
}

function toPlanChangeDto(change: PlanChange): PlanChangeDto {
  const { id, appointment, fromPractitioner, fromStartsAt, toPractitioner, toStartsAt } = change
  const { patient, service, onlyWithPractitioner } = appointment
  const from = toTimeDto(fromPractitioner, fromStartsAt)
  const to = toPractitioner && toStartsAt ? toTimeDto(toPractitioner, toStartsAt) : null

  return {
    id,
    appointmentId: appointment.id,
    patient: { id: patient.id, name: patient.name, phone: patient.phone },
    service: { id: service.id, name: service.name },
    onlyWithPractitioner,
    from,
    to,
    reason: change.reason,
    message: to && writeMoved(toBooking(patient.name, to)),
    undoMessage: to && writeCorrection(toBooking(patient.name, from)),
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
    absence: absence && {
      practitionerId: absence.practitionerId,
      from: absence.fromDate,
      to: absence.toDate,
      reason: absence.reason,
    },
    changes: changes.map(toPlanChangeDto),
  }
}
