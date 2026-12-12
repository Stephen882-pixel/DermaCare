import type { AppointmentDto } from './appointment.ts'
import type { SlotDto } from './slot.ts'

export type CourseSessionDto = {
  startsAt: string
  isFree: boolean
  otherTimes: SlotDto[]
}

export type CoursePreviewDto = { sessions: CourseSessionDto[] }

export type CourseDto = {
  id: number
  patient: { id: number; name: string }
  service: { id: number; name: string }
  sessions: AppointmentDto[]
}
