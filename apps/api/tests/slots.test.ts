import { addDays, type SlotDto } from '@dermacare/shared'
import request from 'supertest'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import { saveSlotSearch } from '../src/modules/appointments/index.ts'
import { Appointment } from '../src/modules/appointments/models/appointment.model.ts'
import { Patient } from '../src/modules/patients/index.ts'
import { at, next } from './clinic-dates.ts'
import { emptyTables } from './empty-tables.ts'
import { logIn } from './log-in.ts'

const kamau = 1
const otieno = 2
const hassan = 3
const consultation = 1
const laser = 7

const wednesday = next(3)
const sunday = next(7)

const api = request.agent(app)

async function findSlots(query: object = {}): Promise<SlotDto[]> {
  const response = await api.get('/api/slots').query({
    serviceId: consultation,
    practitionerId: otieno,
    from: wednesday,
    to: wednesday,
    ...query,
  })
  expect(response.status).toBe(200)
  return response.body
}

const times = (slots: SlotDto[]) =>
  slots.map(({ startsAt }) =>
    new Date(startsAt).toLocaleTimeString('en-GB', {
      timeZone: 'Africa/Nairobi',
      timeStyle: 'short',
    }),
  )

beforeAll(async () => {
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(emptyTables)
afterEach(() => {
  vi.useRealTimers()
})
afterAll(() => sequelize.close())

describe('GET /api/slots', () => {
  test('offers times that fit within the working hours', async () => {
    const slots = await findSlots()

    expect(slots[0]).toEqual({
      startsAt: new Date(at(wednesday, '08:00')).toISOString(),
      endsAt: new Date(at(wednesday, '08:30')).toISOString(),
      practitioner: { id: otieno, name: 'Dr. Samuel Otieno' },
    })
    expect(times(slots).at(-1)).toBe('12:00')
  })

  test('leaves out times that overlap a booking, until it is cancelled', async () => {
    const patient = await Patient.create({
      name: 'Daniel Maina',
      phone: '+254700000002',
      dateOfBirth: '1981-07-02',
      payer: 'sha',
    })
    const booking = await Appointment.create({
      patientId: patient.id,
      practitionerId: otieno,
      serviceId: consultation,
      startsAt: new Date(at(wednesday, '10:00')),
      endsAt: new Date(at(wednesday, '10:30')),
    })
    const around = { after: '09:30', before: '11:00' }

    expect(times(await findSlots(around))).toEqual(['09:30', '10:30'])
    expect(times(await findSlots({ ...around, ignoredAppointmentId: booking.id }))).toHaveLength(5)
    expect(
      times(await findSlots({ ...around, practitionerId: hassan, patientId: patient.id })),
    ).toEqual(['09:30', '10:30'])
    await booking.update({ status: 'cancelled' })
    expect(times(await findSlots(around))).toEqual(['09:30', '09:45', '10:00', '10:15', '10:30'])
  })

  test('offers everyone who does the service, in order of time', async () => {
    const slots = await findSlots({ practitionerId: undefined, before: '08:45' })

    expect(times(slots)).toEqual(['08:00', '08:00', '08:00', '08:15', '08:15', '08:15'])
    expect(slots.slice(0, 3).map(({ practitioner }) => practitioner.id)).toEqual([
      kamau,
      otieno,
      hassan,
    ])
  })

  test('can look for one day of the week', async () => {
    const slots = await findSlots({ to: addDays(wednesday, 13), isoWeekday: 3, before: '08:30' })

    expect(slots.map(({ startsAt }) => startsAt)).toEqual([
      new Date(at(wednesday, '08:00')).toISOString(),
      new Date(at(addDays(wednesday, 7), '08:00')).toISOString(),
    ])
  })

  test('finds nothing when nobody works or offers the service', async () => {
    expect(await findSlots({ from: sunday, to: sunday })).toEqual([])
    expect(await findSlots({ serviceId: laser })).toEqual([])
  })

  test('leaves out times that have passed', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(at(wednesday, '11:20')) })
    api.auth(await logIn(), { type: 'bearer' })

    expect(times(await findSlots())).toEqual(['11:30', '11:45', '12:00'])
  })

  test.each([
    ['to', { to: addDays(wednesday, -1) }],
    ['to', { to: addDays(wednesday, 31) }],
    ['serviceId', { serviceId: undefined }],
    ['isoWeekday', { isoWeekday: 8 }],
    ['after', { after: '25:00' }],
  ])('refuses a wrong %s', async (field, query) => {
    const response = await api
      .get('/api/slots')
      .query({ serviceId: consultation, from: wednesday, to: wednesday, ...query })

    expect(response.status).toBe(400)
    expect(Object.keys(response.body.fields)).toEqual([field])
  })
})

describe('GET /api/slots/searches/:id', () => {
  test('repeats a saved search, so it shows what is free now', async () => {
    const { id: patientId, name } = await Patient.create({
      name: 'Daniel Maina',
      phone: '+254700000002',
      dateOfBirth: '1981-07-02',
      payer: 'sha',
    })
    const search = {
      serviceId: consultation,
      practitionerId: otieno,
      from: wednesday,
      to: wednesday,
    }
    const searchId = await saveSlotSearch({ ...search, patientId })
    await Appointment.create({
      patientId,
      practitionerId: otieno,
      serviceId: consultation,
      startsAt: new Date(at(wednesday, '08:00')),
      endsAt: new Date(at(wednesday, '08:30')),
    })
    const { body } = await api.get(`/api/slots/searches/${searchId}`)

    expect(body).toMatchObject({
      service: { id: consultation, name: expect.any(String) },
      patient: { id: patientId, name },
      isMove: false,
    })
    expect(body.slots).toEqual(await findSlots({ patientId }))
    expect(times(body.slots)[0]).toBe('08:30')
  })

  test('counts the own time of a booking as free when it is moved', async () => {
    const { id: patientId } = await Patient.create({
      name: 'Daniel Maina',
      phone: '+254700000002',
      dateOfBirth: '1981-07-02',
      payer: 'sha',
    })
    const { id: ignoredAppointmentId } = await Appointment.create({
      patientId,
      practitionerId: otieno,
      serviceId: consultation,
      startsAt: new Date(at(wednesday, '08:00')),
      endsAt: new Date(at(wednesday, '08:30')),
    })
    const search = { serviceId: consultation, patientId, from: wednesday, to: wednesday }
    const searchId = await saveSlotSearch({ ...search, ignoredAppointmentId })

    const { body } = await api.get(`/api/slots/searches/${searchId}`)
    expect(body.isMove).toBe(true)
    expect(times(body.slots)[0]).toBe('08:00')
  })

  test('works without a patient, and not for an unknown search', async () => {
    const searchId = await saveSlotSearch({ serviceId: laser, from: wednesday, to: wednesday })

    expect((await api.get(`/api/slots/searches/${searchId}`)).body.patient).toBeNull()
    expect((await api.get('/api/slots/searches/999999')).status).toBe(404)
  })
})
