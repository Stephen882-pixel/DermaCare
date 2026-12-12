import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import { Activity } from '../src/modules/activity/models/activity.model.ts'
import { Appointment } from '../src/modules/appointments/models/appointment.model.ts'
import type { CourseSessionDto } from '../src/modules/courses/dtos/course-preview.dto.ts'
import { Course } from '../src/modules/courses/models/course.model.ts'
import { Patient } from '../src/modules/patients/index.ts'
import { addDays } from '../src/shared/clinic-time.ts'
import { at, next } from './clinic-dates.ts'
import { logIn } from './log-in.ts'

const otieno = 2
const lilian = 4
const consultation = 1
const laser = 7

const saturday = next(6)
const saturdays = [0, 1, 2, 3, 4, 5].map((index) => addDays(saturday, index * 28))
const iso = (date: string, time: string) => new Date(at(date, time)).toISOString()
const tenOClock = saturdays.map((date) => iso(date, '10:00'))

const api = request.agent(app)
let wanjiru: Patient
let daniel: Patient

const preview = (changes: object = {}) =>
  api.post('/api/courses/preview').send({
    patientId: wanjiru.id,
    practitionerId: lilian,
    serviceId: laser,
    firstSessionAt: at(saturday, '10:00'),
    sessions: 6,
    ...changes,
  })

const bookCourse = (changes: object = {}) =>
  api.post('/api/courses').send({
    patientId: wanjiru.id,
    practitionerId: lilian,
    serviceId: laser,
    startTimes: tenOClock,
    ...changes,
  })

const bookForDaniel = (date: string) =>
  Appointment.create({
    patientId: daniel.id,
    practitionerId: lilian,
    serviceId: laser,
    startsAt: new Date(at(date, '10:00')),
    endsAt: new Date(at(date, '10:45')),
  })

beforeAll(async () => {
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(async () => {
  await Activity.destroy({ truncate: true })
  await Patient.destroy({ truncate: true, cascade: true })
  const details = { phone: '+254700000001', dateOfBirth: '1990-01-01', payer: 'self' } as const
  wanjiru = await Patient.create({ ...details, name: 'Wanjiru Njoroge' })
  daniel = await Patient.create({ ...details, name: 'Daniel Maina' })
})
afterAll(() => sequelize.close())

describe('POST /api/courses/preview', () => {
  test('keeps the day and time, with the smallest gap of the service', async () => {
    const response = await preview()

    expect(response.status).toBe(200)
    expect(response.body.sessions).toEqual(
      tenOClock.map((startsAt) => ({ startsAt, isFree: true, otherTimes: [] })),
    )
    expect(await Appointment.count()).toBe(0)
  })

  test('offers other times only for the date that clashes, nearest first', async () => {
    await bookForDaniel(saturdays[3])
    const sessions: CourseSessionDto[] = (await preview()).body.sessions

    expect(sessions.map(({ isFree }) => isFree)).toEqual([true, true, true, false, true, true])
    expect(sessions[3].otherTimes.slice(0, 2).map(({ startsAt }) => startsAt)).toEqual([
      iso(saturdays[3], '09:15'),
      iso(saturdays[3], '10:45'),
    ])
  })

  test('accepts a longer gap, but not a shorter one', async () => {
    const { body } = await preview({ sessions: 2, gapWeeks: 5 })

    expect(body.sessions[1].startsAt).toBe(iso(addDays(saturday, 35), '10:00'))
    expect((await preview({ gapWeeks: 3 })).status).toBe(400)
  })

  test('refuses a service that is not given as a course', async () => {
    const response = await preview({ practitionerId: otieno, serviceId: consultation })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('New patient consultation is not given as a course')
  })
})

describe('POST /api/courses', () => {
  test('books every session', async () => {
    const response = await bookCourse()

    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({
      patient: { id: wanjiru.id, name: 'Wanjiru Njoroge' },
      service: { id: laser, name: 'Laser session' },
      sessions: tenOClock.map((startsAt) => ({ startsAt, courseId: response.body.id })),
    })
    expect((await api.get(`/api/courses/${response.body.id}`)).body).toEqual(response.body)
  })

  test('books nothing when one session clashes', async () => {
    await bookForDaniel(saturdays[3])
    const response = await bookCourse()

    expect(response.status).toBe(409)
    expect(response.body.error).toBe(
      'Session 4: The practitioner already has a booking at that time',
    )
    expect(await Appointment.count()).toBe(1)
    expect(await Course.count()).toBe(0)
    expect(await Activity.count()).toBe(0)
  })

  test('refuses sessions that are too close together or out of order', async () => {
    const tooClose = [at(saturday, '10:00'), at(addDays(saturday, 27), '10:00')]

    expect((await bookCourse({ startTimes: tooClose })).status).toBe(400)
    expect((await bookCourse({ startTimes: tenOClock.toReversed() })).status).toBe(400)
  })

  test('refuses a session outside working hours', async () => {
    const startTimes = [tenOClock[0], iso(saturdays[1], '13:30')]
    const response = await bookCourse({ startTimes })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Session 2: Lilian Chebet is not working at that time')
  })
})

test('GET /api/courses/:id answers 404 for an unknown course', async () => {
  expect((await api.get('/api/courses/999999')).status).toBe(404)
})
