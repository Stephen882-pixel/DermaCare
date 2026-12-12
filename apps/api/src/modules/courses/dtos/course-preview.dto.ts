import type { SlotDto } from '@dermacare/shared'

export type CourseSessionDto = {
  startsAt: string
  isFree: boolean
  otherTimes: SlotDto[]
}

export type CoursePreviewDto = { sessions: CourseSessionDto[] }
