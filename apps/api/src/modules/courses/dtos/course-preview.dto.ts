import type { SlotDto } from '../../appointments/index.ts'

export type CourseSessionDto = {
  startsAt: string
  isFree: boolean
  otherTimes: SlotDto[]
}

export type CoursePreviewDto = { sessions: CourseSessionDto[] }
