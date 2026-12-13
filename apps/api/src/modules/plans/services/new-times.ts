import { type AppointmentDto, clinicDay, minutesIntoDay, type SlotDto } from '@dermacare/shared'
import { findSlots } from '../../appointments/index.ts'

export type Away = { practitionerId: number; from: string; to: string }
export type TakenTime = {
  practitionerId: number
  patientId: number
  startsAt: string
  endsAt: string
}

type Search = {
  booking: AppointmentDto
  away?: Away | null
  taken: TakenTime[]
  from: string
  to: string
  practitionerId?: number
  after?: string
  before?: string
}

export async function findNewTimes({ booking, away, taken, practitionerId, ...period }: Search) {
  const slots = await findSlots({
    serviceId: booking.service.id,
    patientId: booking.patient.id,
    practitionerId: booking.onlyWithPractitioner ? booking.practitioner.id : practitionerId,
    ignoredAppointmentId: booking.id,
    ...period,
  })

  return slots.filter(
    (slot) => !(away && isAway(slot, away)) && !isTaken(slot, booking.patient.id, taken),
  )
}

function isAway({ practitioner, startsAt }: SlotDto, away: Away) {
  const { date } = clinicDay(new Date(startsAt))
  return practitioner.id === away.practitionerId && away.from <= date && date <= away.to
}

function isTaken(slot: SlotDto, patientId: number, taken: TakenTime[]) {
  return taken.some(
    (other) =>
      (other.practitionerId === slot.practitioner.id || other.patientId === patientId) &&
      other.startsAt < slot.endsAt &&
      slot.startsAt < other.endsAt,
  )
}

export function pickNearest(slots: SlotDto[], wanted: Date): SlotDto | undefined {
  const rank = ({ startsAt }: SlotDto) => {
    const time = new Date(startsAt)
    const distance = Math.abs(minutesIntoDay(time) - minutesIntoDay(wanted))
    return { date: clinicDay(time).date, distance }
  }

  return slots
    .map((slot) => ({ slot, ...rank(slot) }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.distance - b.distance)[0]?.slot
}
