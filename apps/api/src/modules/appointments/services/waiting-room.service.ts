import createError from 'http-errors'
import { clinicDay, clinicToday } from '../../../shared/clinic-time.ts'
import { recordActivity } from '../../activity/index.ts'
import { getPatient } from '../../patients/index.ts'
import type { AddWalkInDto } from '../dtos/add-walk-in.dto.ts'
import type { WaitingPatientDto } from '../dtos/waiting-patient.dto.ts'
import { createAppointment } from '../repositories/appointment.repository.ts'
import { listAppointments } from './appointment.service.ts'
import { changeStatus, saveBooking } from './save-booking.ts'
import { findSlots } from './slot.service.ts'

function minutesSince(time: string) {
  return Math.floor((Date.now() - new Date(time).getTime()) / (60 * 1000))
}

export async function listWaitingPatients(): Promise<WaitingPatientDto[]> {
  const today = clinicToday()
  const appointments = await listAppointments({ from: today, to: today })

  return appointments
    .filter(({ status }) => status === 'waiting')
    .sort((a, b) => a.checkedInAt!.localeCompare(b.checkedInAt!))
    .map((appointment) => ({
      ...appointment,
      waitedMinutes: minutesSince(appointment.checkedInAt!),
    }))
}

export async function addWalkIn(userId: number, data: AddWalkInDto) {
  await getPatient(data.patientId)

  const today = clinicToday()
  const [slot] = await findSlots({ ...data, from: today, to: today })
  if (!slot) throw createError(409, 'There is no free time left today for this service')

  return saveBooking(async (transaction) => {
    const appointment = await createAppointment(
      {
        patientId: data.patientId,
        serviceId: data.serviceId,
        practitionerId: slot.practitioner.id,
        startsAt: new Date(slot.startsAt),
        endsAt: new Date(slot.endsAt),
        status: 'waiting',
        checkedInAt: new Date(),
      },
      transaction,
    )
    const details = { appointmentId: appointment.id }
    await recordActivity(userId, 'appointment.walk_in_added', details, transaction)
    return appointment
  })
}

export function checkIn(userId: number, id: number) {
  return changeStatus(userId, id, 'booked', 'appointment.checked_in', ({ startsAt }) => {
    if (clinicDay(startsAt).date !== clinicToday()) {
      throw createError(409, 'This booking is not for today')
    }
    return { status: 'waiting', checkedInAt: new Date() }
  })
}

export function callIn(userId: number, id: number) {
  return changeStatus(userId, id, 'waiting', 'appointment.called_in', () => ({
    status: 'with_doctor',
    calledInAt: new Date(),
  }))
}

export function finish(userId: number, id: number) {
  return changeStatus(userId, id, 'with_doctor', 'appointment.finished', () => ({
    status: 'to_pay',
  }))
}

export function markMissed(userId: number, id: number) {
  return changeStatus(userId, id, 'booked', 'appointment.missed', ({ startsAt }) => {
    if (startsAt > new Date()) throw createError(409, 'This booking has not started yet')
    return { status: 'missed' }
  })
}
