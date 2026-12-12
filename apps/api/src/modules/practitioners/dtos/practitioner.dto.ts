import type { Practitioner } from '../models/practitioner.model.ts'
import type { Service } from '../models/service.model.ts'
import type { WorkingHours } from '../models/working-hours.model.ts'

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

export type PractitionerDto = {
  id: number
  name: string
  role: string
  services: ServiceDto[]
  workingHours: WorkingHoursDto[]
}

export function toServiceDto(service: Service): ServiceDto {
  const { id, name, durationMinutes, price, minGapDays, isInsured } = service
  return { id, name, durationMinutes, price, minGapDays, isInsured }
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
