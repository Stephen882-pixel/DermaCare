import { clinicDay, formatShortDate, formatTime, formatWeekday } from './clinic-time.ts'

export type SlotDto = {
  startsAt: string
  endsAt: string
  practitioner: { id: number; name: string }
}

export type SlotSearchDto = {
  service: { id: number; name: string }
  patient: { id: number; name: string } | null
  isMove: boolean
  slots: SlotDto[]
}

export function describeSlot({ startsAt, practitioner }: SlotDto) {
  const start = new Date(startsAt)
  const { date } = clinicDay(start)
  return `${formatWeekday(date)} ${formatShortDate(date)}, ${formatTime(start)} with ${practitioner.name}`
}
