import type { Practitioner } from '../models/practitioner.model.ts'
import type { Service } from '../models/service.model.ts'
import type { WorkingHours } from '../models/working-hours.model.ts'

export type ServiceDto = {
  id: number
  name: string
  durationMinutes: number
  price: number
  minGapDays: number | null
}

export type WorkingHoursDto = {
  isoWeekday: number
  startsAt: string
  endsAt: string
}

export type PractitionerDto = {
  id: number
  name: string
  role: string
  services: ServiceDto[]
  workingHours: WorkingHoursDto[]
}

function toServiceDto({ id, name, durationMinutes, price, minGapDays }: Service): ServiceDto {
  return { id, name, durationMinutes, price, minGapDays }
}

function toWorkingHoursDto({ isoWeekday, startsAt, endsAt }: WorkingHours): WorkingHoursDto {
  return { isoWeekday, startsAt: startsAt.slice(0, 5), endsAt: endsAt.slice(0, 5) }
}

export function toPractitionerDto(practitioner: Practitioner): PractitionerDto {
  return {
    id: practitioner.id,
    name: practitioner.name,
    role: practitioner.role,
    services: practitioner.services.map(toServiceDto),
    workingHours: practitioner.workingHours.map(toWorkingHoursDto),
  }
}
