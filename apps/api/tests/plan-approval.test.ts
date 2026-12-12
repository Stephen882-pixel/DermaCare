import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import { Activity } from '../src/modules/activity/models/activity.model.ts'
import { Appointment } from '../src/modules/appointments/models/appointment.model.ts'
import { Message } from '../src/modules/messages/models/message.model.ts'
import { Patient } from '../src/modules/patients/index.ts'
import type { PlanDto } from '../src/modules/plans/dtos/plan.dto.ts'
import { Absence } from '../src/modules/practitioners/index.ts'
import { addDays, addMinutes } from '../src/shared/clinic-time.ts'
import { at, next } from './clinic-dates.ts'
import { logIn } from './log-in.ts'

const kamau = 1
const otieno = 2
const review = 2

const monday = next(1)
const tuesday = addDays(monday, 1)
const instant = (date: string, time: string) => new Date(at(date, time))

const api = request.agent(app)
let wanjiru: Patient
let daniel: Patient
let first: Appointment
let second: Appointment
let plan: PlanDto

const book = (patient: Patient, time: string, practitionerId = otieno) =>
  Appointment.create({
    patientId: patient.id,
    practitionerId,
    serviceId: review,
    startsAt: instant(monday, time),
    endsAt: addMinutes(instant(monday, time), 15),
  })

const act = (action: string) => api.post(`/api/plans/${plan.id}/${action}`)
const getStatus = async () => (await api.get(`/api/plans/${plan.id}`)).body.status

async function getPlaces() {
  await Promise.all([first.reload(), second.reload()])
  return [first, second].map(({ practitionerId, startsAt }) => [practitionerId, startsAt])
}

const oldPlaces = [
  [otieno, instant(monday, '10:00')],
  [otieno, instant(monday, '11:00')],
]
const newPlaces = [
  [kamau, instant(monday, '10:00')],
  [kamau, instant(monday, '11:00')],
]

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: instant(monday, '08:00') })
  api.auth(await logIn(), { type: 'bearer' })
  await Absence.destroy({ truncate: true, cascade: true })
  await Patient.destroy({ truncate: true, cascade: true })

  const details = { phone: '+254700000001', dateOfBirth: '1990-01-01', payer: 'self' } as const
  wanjiru = await Patient.create({ ...details, name: 'Wanjiru Njoroge' })
  daniel = await Patient.create({ ...details, name: 'Daniel Maina' })
  first = await book(wanjiru, '10:00')
  second = await book(daniel, '11:00')

  const absence = { from: monday, to: monday, reason: 'sick' }
  plan = (await api.post(`/api/practitioners/${otieno}/absences`).send(absence)).body
  await Activity.destroy({ truncate: true })
})
afterEach(() => {
  vi.useRealTimers()
})
afterAll(async () => {
  await Absence.destroy({ truncate: true, cascade: true })
  await sequelize.close()
})

describe('POST /api/plans/:id/approve', () => {
  test('moves everyone and marks the practitioner as away', async () => {
    const response = await act('approve')

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({
      status: 'done',
      approvedAt: instant(monday, '08:00').toISOString(),
    })
    expect(await getPlaces()).toEqual(newPlaces)
    expect(await Absence.count({ where: { isConfirmed: true } })).toBe(1)

    const activities = await Activity.findAll({ order: ['id'] })
    expect(activities.map(({ action }) => action)).toEqual([
      'appointment.updated',
      'appointment.updated',
      'plan.approved',
      'message.sent',
      'message.sent',
    ])
  })

  test('carries the plan out once when pressed twice', async () => {
    const responses = await Promise.all([act('approve'), act('approve')])

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409])
    expect(await getStatus()).toBe('done')
    expect(await Activity.count({ where: { action: 'appointment.updated' } })).toBe(2)
  })

  test.each([
    [
      'a booking was cancelled',
      () => second.update({ status: 'cancelled' }),
      'The booking of Daniel Maina has changed',
    ],
    [
      'the planned time was taken',
      () => book(wanjiru, '11:00', kamau),
      'Daniel Maina: The practitioner already has a booking at that time',
    ],
    [
      'the practitioner got a new booking',
      () => book(daniel, '15:00'),
      'Daniel Maina has a new booking',
    ],
    [
      'the patient now only wants their own doctor',
      () => second.update({ onlyWithPractitioner: true }),
      'Daniel Maina: This patient only wants to see the practitioner they are booked with',
    ],
    [
      'the colleague is away too',
      () =>
        Absence.create({
          practitionerId: kamau,
          fromDate: monday,
          toDate: monday,
          reason: 'sick',
          isConfirmed: true,
        }),
      'Wanjiru Njoroge: Dr. Njeri Kamau is not working at that time',
    ],
  ])('moves nobody when %s', async (_case, change, error) => {
    await change()
    const response = await act('approve')

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error })
    expect(await getPlaces()).toEqual(oldPlaces)
    expect(await getStatus()).toBe('outdated')
    expect(await Activity.count()).toBe(0)
    expect(await Message.count()).toBe(0)
  })

  test('refuses when a planned time has passed', async () => {
    vi.setSystemTime(instant(monday, '10:30'))

    expect((await act('approve')).body.error).toBe(
      'The time planned for Wanjiru Njoroge has passed',
    )
  })

  test('asks for a time first when one patient has none, and stays open', async () => {
    await sequelize.query(
      `UPDATE plan_changes SET to_practitioner_id = NULL, to_starts_at = NULL
       WHERE appointment_id = ${second.id}`,
    )

    expect((await act('approve')).body.error).toBe('Choose a new time for Daniel Maina first')
    expect(await getStatus()).toBe('open')
  })
})

describe('the messages of a plan', () => {
  const getMessages = async () => (await api.get('/api/messages')).body

  test('are sent on approval, exactly as the plan showed them', async () => {
    expect(await getMessages()).toEqual([])
    await act('approve')

    expect(await getMessages()).toMatchObject([
      { kind: 'moved', patient: { name: 'Daniel Maina' }, text: plan.changes[1].message },
      { kind: 'moved', patient: { name: 'Wanjiru Njoroge' }, text: plan.changes[0].message },
    ])
  })

  test('are corrected when the plan is undone', async () => {
    await act('approve')
    await act('undo')

    expect((await getMessages()).slice(0, 2)).toMatchObject([
      { kind: 'correction', text: plan.changes[1].undoMessage },
      { kind: 'correction', text: plan.changes[0].undoMessage },
    ])
  })
})

describe('POST /api/plans/:id/cancel', () => {
  test('closes the plan and moves nobody', async () => {
    expect((await act('cancel')).body.status).toBe('cancelled')
    expect(await getPlaces()).toEqual(oldPlaces)
    expect((await act('approve')).status).toBe(409)
  })
})

describe('POST /api/plans/:id/undo', () => {
  test('puts everyone back within 10 minutes', async () => {
    await act('approve')
    vi.setSystemTime(instant(monday, '08:10'))
    const response = await act('undo')

    expect(response.status).toBe(200)
    expect(response.body.status).toBe('undone')
    expect(await getPlaces()).toEqual(oldPlaces)
    expect(await Absence.count({ where: { isConfirmed: true } })).toBe(0)
  })

  test('is refused after 10 minutes', async () => {
    await act('approve')
    vi.setSystemTime(addMinutes(instant(monday, '08:10'), 1))

    expect((await act('undo')).body.error).toBe('A plan can only be undone for 10 minutes')
    expect(await getPlaces()).toEqual(newPlaces)
  })

  test('is refused when a booking changed after the approval', async () => {
    await act('approve')
    await api
      .patch(`/api/appointments/${second.id}`)
      .send({ startsAt: instant(tuesday, '10:00').toISOString() })

    expect((await act('undo')).body.error).toBe('The booking of Daniel Maina has changed')
    expect(await getStatus()).toBe('done')
  })

  test('is refused for a plan that was not approved', async () => {
    expect((await act('undo')).status).toBe(409)
  })
})
