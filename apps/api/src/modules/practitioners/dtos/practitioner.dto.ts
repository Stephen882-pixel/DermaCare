import type { AbsenceDto, PractitionerDto, ServiceDto, WorkingHoursDto } from '@dermacare/shared'
import type { Absence } from '../models/absence.model.ts'
import type { Practitioner } from '../models/practitioner.model.ts'
import type { Service } from '../models/service.model.ts'
import type { WorkingHours } from '../models/working-hours.model.ts'

export function toServiceDto(service: Service): ServiceDto {
  const { id, name, durationMinutes, price, minGapDays, isInsured } = service
  return { id, name, durationMinutes, price, minGapDays, isInsured }
}

function toWorkingHoursDto({ isoWeekday, startsAt, endsAt }: WorkingHours): WorkingHoursDto {
  return { isoWeekday, startsAt: startsAt.slice(0, 5), endsAt: endsAt.slice(0, 5) }
}

function toAbsenceDto({ fromDate, toDate, reason }: Absence): AbsenceDto {
  return { from: fromDate, to: toDate, reason }
}

export function toPractitionerDto(practitioner: Practitioner): PractitionerDto {
  return {
    id: practitioner.id,
    name: practitioner.name,
    role: practitioner.role,
    services: practitioner.services.map(toServiceDto),
    workingHours: practitioner.workingHours.map(toWorkingHoursDto),
    absences: practitioner.absences.map(toAbsenceDto),
  }
}
