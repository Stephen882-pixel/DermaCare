import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import { Appointment } from '../src/modules/appointments/models/appointment.model.ts'
import { Patient } from '../src/modules/patients/index.ts'
import { clinicDay } from '../src/shared/clinic-time.ts'
import { logIn } from './log-in.ts'

const otieno = 2
const hassan = 3
const consultation = 1
const review = 2
const laser = 7

const api = request.agent(app)
let wanjiru: Patient
let daniel: Patient

function next(isoWeekday: number) {
  const day = new Date()
  do day.setUTCDate(day.getUTCDate() + 1)
  while (clinicDay(day).isoWeekday !== isoWeekday)
  return clinicDay(day).date
}

const monday = next(1)
const tuesday = next(2)
const wednesday = next(3)
const sunday = next(7)

const at = (date: string, time: string) => `${date}T${time}:00+03:00`

const book = (changes: object = {}) =>
  api.post('/api/appointments').send({
    patientId: wanjiru.id,
    practitionerId: otieno,
    serviceId: consultation,
    startsAt: at(monday, '10:00'),
    ...changes,
  })

beforeAll(async () => {
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(async () => {
  await Patient.destroy({ truncate: true, cascade: true })
  const details = { phone: '+254700000001', dateOfBirth: '1990-01-01', payer: 'self' } as const
  wanjiru = await Patient.create({ ...details, name: 'Wanjiru Njoroge' })
  daniel = await Patient.create({ ...details, name: 'Daniel Maina' })
})
afterAll(() => sequelize.close())

describe('POST /api/appointments', () => {
  test('books for as long as the service takes', async () => {
    const response = await book({ onlyWithPractitioner: true })

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      id: expect.any(Number),
      startsAt: new Date(at(monday, '10:00')).toISOString(),
      endsAt: new Date(at(monday, '10:30')).toISOString(),
      status: 'booked',
      onlyWithPractitioner: true,
      patient: { id: wanjiru.id, name: 'Wanjiru Njoroge', phone: '+254700000001' },
      practitioner: { id: otieno, name: 'Dr. Samuel Otieno' },
      service: { id: consultation, name: 'New patient consultation' },
    })
  })

  test('refuses a service the practitioner does not offer', async () => {
    const response = await book({ serviceId: laser })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Dr. Samuel Otieno does not offer this service')
  })

  test.each([
    ['before opening', monday, '07:45', 400],
    ['at opening', monday, '08:00', 201],
    ['ending at closing', monday, '16:30', 201],
    ['running past closing', monday, '16:45', 400],
    ['around midnight', monday, '23:45', 400],
    ['on a Wednesday afternoon', wednesday, '12:15', 400],
    ['on a Sunday', sunday, '10:00', 400],
  ])('checks working hours: %s', async (_case, date, time, status) => {
    expect((await book({ startsAt: at(date, time) })).status).toBe(status)
  })

  test('refuses a time in the past', async () => {
    const response = await book({ startsAt: at('2020-01-06', '10:00') })

    expect(response.body.fields).toEqual({ startsAt: ['Choose a time in the future'] })
  })

  test.each(['patientId', 'practitionerId'])('refuses an unknown %s', async (field) => {
    expect((await book({ [field]: 999999 })).status).toBe(404)
  })
})

describe('overlapping bookings', () => {
  beforeEach(() => book())

  test('are refused for one practitioner', async () => {
    const response = await book({ patientId: daniel.id, startsAt: at(monday, '10:15') })

    expect(response.status).toBe(409)
    expect(response.body.error).toBe('The practitioner already has a booking at that time')
  })

  test('are refused for one patient', async () => {
    const response = await book({ practitionerId: hassan, startsAt: at(monday, '10:15') })

    expect(response.status).toBe(409)
    expect(response.body.error).toBe('The patient already has a booking at that time')
  })

  test('do not include one that starts when the other ends', async () => {
    const response = await book({ patientId: daniel.id, startsAt: at(monday, '10:30') })

    expect(response.status).toBe(201)
  })

  test.each(['cancelled', 'missed'] as const)('do not count when %s', async (status) => {
    await Appointment.update({ status }, { where: {} })

    expect((await book()).status).toBe(201)
  })

  test('are refused when two requests arrive together', async () => {
    const startsAt = at(tuesday, '10:00')
    const responses = await Promise.all([
      book({ startsAt }),
      book({ startsAt, patientId: daniel.id }),
    ])

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409])
  })
})

describe('GET /api/appointments', () => {
  const times = async (query: object) => {
    const response = await api.get('/api/appointments').query(query)
    return response.body.map(({ startsAt }: { startsAt: string }) => startsAt)
  }
  const iso = (date: string, time: string) => new Date(at(date, time)).toISOString()

  beforeEach(async () => {
    await book({ startsAt: at(monday, '16:30') })
    await book({ startsAt: at(monday, '08:00'), serviceId: review, patientId: daniel.id })
    await book({ startsAt: at(tuesday, '09:00'), practitionerId: hassan })
  })

  test('lists a day in order of time', async () => {
    expect(await times({ from: monday, to: monday })).toEqual([
      iso(monday, '08:00'),
      iso(monday, '16:30'),
    ])
  })

  test('filters by practitioner', async () => {
    expect(await times({ from: tuesday, to: tuesday, practitionerId: hassan })).toEqual([
      iso(tuesday, '09:00'),
    ])
    expect(await times({ from: tuesday, to: tuesday, practitionerId: otieno })).toEqual([])
  })

  test('lists everything for one patient', async () => {
    expect((await times({ patientId: wanjiru.id })).length).toBe(2)
  })

  test('needs a date range or a patient', async () => {
    const response = await api.get('/api/appointments').query({ from: monday })

    expect(response.status).toBe(400)
  })
})
