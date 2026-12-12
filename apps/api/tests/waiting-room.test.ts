import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import { Activity } from '../src/modules/activity/models/activity.model.ts'
import type { WaitingPatientDto } from '../src/modules/appointments/dtos/waiting-patient.dto.ts'
import { Appointment } from '../src/modules/appointments/models/appointment.model.ts'
import { Patient } from '../src/modules/patients/index.ts'
import { at, next } from './clinic-dates.ts'
import { logIn } from './log-in.ts'

const kamau = 1
const otieno = 2
const consultation = 1
const laser = 7

const monday = next(1)
const tuesday = next(2)
const instant = (time: string) => new Date(at(monday, time))

const api = request.agent(app)
let patients: Patient[]

const setTime = (time: string) => vi.setSystemTime(instant(time))

const createBooking = (patient: Patient, startsAt: Date) =>
  Appointment.create({
    patientId: patient.id,
    practitionerId: otieno,
    serviceId: consultation,
    startsAt,
    endsAt: new Date(startsAt.getTime() + 30 * 60 * 1000),
  })

const act = (appointment: Appointment, action: string) =>
  api.post(`/api/appointments/${appointment.id}/${action}`)

const getWaitingRoom = async (): Promise<WaitingPatientDto[]> =>
  (await api.get('/api/waiting-room')).body

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: instant('09:00') })
  api.auth(await logIn(), { type: 'bearer' })
  await Activity.destroy({ truncate: true })
  await Patient.destroy({ truncate: true, cascade: true })
  patients = await Patient.bulkCreate(
    ['Wanjiru Njoroge', 'Daniel Maina', 'Achieng Odhiambo'].map((name) => ({
      name,
      phone: '+254700000001',
      dateOfBirth: '1990-01-01',
      payer: 'self',
    })),
  )
})
afterEach(() => {
  vi.useRealTimers()
})
afterAll(() => sequelize.close())

describe('a visit', () => {
  test('goes from booked to waiting, with the doctor and to pay', async () => {
    const booking = await createBooking(patients[0], instant('09:30'))

    expect((await act(booking, 'check-in')).body).toMatchObject({
      status: 'waiting',
      checkedInAt: instant('09:00').toISOString(),
    })
    setTime('09:35')
    expect((await act(booking, 'call-in')).body).toMatchObject({
      status: 'with_doctor',
      calledInAt: instant('09:35').toISOString(),
    })
    expect((await act(booking, 'finish')).body.status).toBe('to_pay')

    const activities = await Activity.findAll({ order: ['id'] })
    expect(activities.map(({ action }) => action)).toEqual([
      'appointment.checked_in',
      'appointment.called_in',
      'appointment.finished',
    ])
  })

  test('cannot skip a step', async () => {
    const booking = await createBooking(patients[0], instant('09:30'))

    expect((await act(booking, 'call-in')).status).toBe(409)
    expect((await act(booking, 'finish')).status).toBe(409)
    await act(booking, 'check-in')
    expect((await act(booking, 'check-in')).status).toBe(409)
    expect((await act(booking, 'missed')).status).toBe(409)
  })

  test('cannot be checked in on another day', async () => {
    const booking = await createBooking(patients[0], new Date(at(tuesday, '09:30')))

    expect((await act(booking, 'check-in')).status).toBe(409)
  })

  test('can be marked as missed once its time has come', async () => {
    const booking = await createBooking(patients[0], instant('09:30'))

    expect((await act(booking, 'missed')).status).toBe(409)
    setTime('09:30')
    expect((await act(booking, 'missed')).body.status).toBe('missed')
  })
})

describe('GET /api/waiting-room', () => {
  test('shows who is waiting today, longest first', async () => {
    const early = await createBooking(patients[0], instant('10:00'))
    const late = await createBooking(patients[1], instant('09:30'))
    const withDoctor = await createBooking(patients[2], instant('11:00'))
    await act(withDoctor, 'check-in')
    await act(withDoctor, 'call-in')
    await act(early, 'check-in')
    setTime('09:10')
    await act(late, 'check-in')
    setTime('09:26')

    const waiting = await getWaitingRoom()
    expect(waiting.map((entry) => [entry.patient.name, entry.waitedMinutes])).toEqual([
      ['Wanjiru Njoroge', 26],
      ['Daniel Maina', 16],
    ])
    expect(waiting[0].practitioner.name).toBe('Dr. Samuel Otieno')
  })
})

describe('POST /api/waiting-room', () => {
  const walkIn = (changes: object = {}) =>
    api
      .post('/api/waiting-room')
      .send({ patientId: patients[0].id, serviceId: consultation, ...changes })

  test('adds a walk-in at the first free time with anyone', async () => {
    const response = await walkIn()

    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({
      status: 'waiting',
      startsAt: instant('09:15').toISOString(),
      checkedInAt: instant('09:00').toISOString(),
      practitioner: { id: kamau },
    })
    expect(await getWaitingRoom()).toHaveLength(1)
  })

  test('waits for the chosen practitioner to be free', async () => {
    await createBooking(patients[1], instant('09:00'))
    const response = await walkIn({ practitionerId: otieno })

    expect(response.body).toMatchObject({
      startsAt: instant('09:30').toISOString(),
      practitioner: { id: otieno },
    })
  })

  test('is refused when no time is left today', async () => {
    setTime('16:45')
    const response = await walkIn()

    expect(response.status).toBe(409)
    expect(response.body.error).toBe('There is no free time left today for this service')
  })

  test('is refused when the practitioner does not offer the service', async () => {
    expect((await walkIn({ practitionerId: otieno, serviceId: laser })).status).toBe(409)
  })

  test('is refused for an unknown patient', async () => {
    expect((await walkIn({ patientId: 999999 })).status).toBe(404)
  })
})
