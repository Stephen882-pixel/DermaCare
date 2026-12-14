import { addDays, type ChatMessageDto } from '@dermacare/shared'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { app } from '../../../app.ts'
import { sequelize } from '../../../database/sequelize.ts'
import { Activity } from '../../activity/models/activity.model.ts'
import { Appointment } from '../../appointments/models/appointment.model.ts'
import { CoursePlan } from '../models/course-plan.model.ts'
import { Course } from '../models/course.model.ts'
import { Patient } from '../../patients/index.ts'
import { at, next } from '../../../../testing/clinic-dates.ts'
import { emptyTables } from '../../../../testing/empty-tables.ts'
import { answerWith, fakeDeepSeek, seenRequests } from '../../../../testing/fake-deepseek.ts'
import { logIn } from '../../../../testing/log-in.ts'

const lilian = 4
const laser = 7
const saturday = next(6)
const saturdays = [0, 1, 2].map((index) => addDays(saturday, index * 28))
const iso = (date: string, time: string) => new Date(at(date, time)).toISOString()
const tenOClock = saturdays.map((date) => iso(date, '10:00'))

const api = request.agent(app)
let wanjiru: Patient
let conversationId: number

async function planCourse(changes: object = {}) {
  const input = {
    patientId: wanjiru.id,
    practitionerId: lilian,
    serviceId: laser,
    firstDate: saturday,
    time: '10:00',
    sessions: 3,
    ...changes,
  }
  answerWith({ calls: [{ name: 'plan_course', input }] }, { pieces: ['Here are the dates.'] })
  await api.post(`/api/chat/${conversationId}/messages`).send({ text: 'Three laser sessions' })
  const result = seenRequests.at(-1)!.messages.findLast(({ role }) => role === 'tool')!
  return JSON.parse(result.content)
}

const book = (id: number, startTimes: string[]) =>
  api.post(`/api/courses/plans/${id}/book`).send({ startTimes })

async function takeTenOClock(date: string) {
  const daniel = await Patient.create({
    name: 'Daniel Maina',
    phone: '+254700000002',
    dateOfBirth: '1990-01-01',
    payer: 'self',
  })
  await Appointment.create({
    patientId: daniel.id,
    practitionerId: lilian,
    serviceId: laser,
    startsAt: new Date(at(date, '10:00')),
    endsAt: new Date(at(date, '10:45')),
  })
}

beforeAll(async () => {
  await new Promise<void>((resolve) => fakeDeepSeek.listen(5998, resolve))
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(async () => {
  await emptyTables()
  seenRequests.length = 0
  conversationId = (await api.post('/api/conversations')).body.id
  wanjiru = await Patient.create({
    name: 'Wanjiru Njoroge',
    phone: '+254700000001',
    dateOfBirth: '1994-03-18',
    payer: 'self',
  })
})
afterAll(async () => {
  fakeDeepSeek.close()
  await sequelize.close()
})

describe('plan_course', () => {
  test('saves a plan, books nothing, and links to it', async () => {
    const result = await planCourse()

    expect(result).toMatchObject({
      status: 'waiting for approval, nothing is booked yet',
      weeksBetweenSessions: 4,
      totalKes: 24000,
      summary: { sessions: 3, freeAtThisTime: 3, needAnotherTime: 0 },
      sessions: saturdays.map((date) => ({ time: `Sat ${date} 10:00`, isFree: true })),
    })
    expect(await Appointment.count()).toBe(0)

    const messages: ChatMessageDto[] = (
      await api.get(`/api/conversations/${conversationId}/messages`)
    ).body
    expect(messages.at(-1)!.text).toBe(
      `Here are the dates.\n\n/course-plans/${result.coursePlanId}`,
    )
  })

  test('names the date that clashes, with other times on that day', async () => {
    await takeTenOClock(saturdays[1])
    const { summary, sessions } = await planCourse()

    expect(summary).toEqual({ sessions: 3, freeAtThisTime: 2, needAnotherTime: 1 })
    expect(sessions[1]).toEqual({
      time: `Sat ${saturdays[1]} 10:00`,
      isFree: false,
      freeThatDay: ['09:15', '10:45', '09:00'],
    })
  })

  test('makes no plan that could never be booked', async () => {
    const sunday = await planCourse({ firstDate: addDays(saturday, 1) })
    expect(sunday.error).toContain('Nothing is free on Sun')
    expect((await planCourse({ gapWeeks: 3 })).error).toBe(
      'Sessions must be at least 28 days apart',
    )
    expect((await planCourse({ firstDate: '2020-01-04' })).error).toContain('in the future')
    expect(await CoursePlan.count()).toBe(0)
  })
})

describe('booking a course plan', () => {
  test('books every session, and the log shows who planned and who booked', async () => {
    const { coursePlanId } = await planCourse()
    const response = await book(coursePlanId, tenOClock)

    expect(response.status).toBe(200)
    expect(response.body.course.sessions.map(({ startsAt }: Appointment) => startsAt)).toEqual(
      tenOClock,
    )
    expect((await api.get(`/api/courses/plans/${coursePlanId}`)).body).toEqual(response.body)

    const activities = await Activity.findAll({ order: ['id'] })
    expect(activities.map(({ action, byAssistant }) => [action, byAssistant])).toEqual([
      ['course.planned', true],
      ['appointment.booked', false],
      ['appointment.booked', false],
      ['appointment.booked', false],
      ['course.booked', false],
    ])
  })

  test('the assistant can see whether it is booked, but has no way to book it', async () => {
    const lookUp = async (name: string, coursePlanId: number) => {
      answerWith({ calls: [{ name, input: { coursePlanId } }] }, { pieces: ['Hm.'] })
      await api.post(`/api/chat/${conversationId}/messages`).send({ text: 'Book them' })
      const result = seenRequests.at(-1)!.messages.findLast(({ role }) => role === 'tool')!
      return JSON.parse(result.content)
    }
    const { coursePlanId } = await planCourse()

    expect((await lookUp('book_course_plan', coursePlanId)).error).toContain('There is no tool')
    expect((await lookUp('get_course_plan', coursePlanId)).status).toContain('nothing is booked')
    await book(coursePlanId, tenOClock)
    expect(await lookUp('get_course_plan', coursePlanId)).toMatchObject({
      status: 'booked',
      bookedSessions: saturdays.map((date) => `Sat ${date} 10:00`),
    })
  })

  test('books once when the button is pressed twice', async () => {
    const { coursePlanId } = await planCourse()
    const responses = await Promise.all([
      book(coursePlanId, tenOClock),
      book(coursePlanId, tenOClock),
    ])

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409])
    expect(await Course.count()).toBe(1)
    expect(await Appointment.count()).toBe(3)
  })

  test('accepts another time, but not another day or another number of sessions', async () => {
    const { coursePlanId } = await planCourse()
    const otherDay = [...tenOClock.slice(0, 2), iso(addDays(saturdays[2], 7), '10:00')]

    expect((await book(coursePlanId, otherDay)).status).toBe(400)
    expect((await book(coursePlanId, tenOClock.slice(0, 2))).status).toBe(400)
    expect(await Appointment.count()).toBe(0)

    const otherTime = [tenOClock[0], iso(saturdays[1], '12:00'), tenOClock[2]]
    expect((await book(coursePlanId, otherTime)).status).toBe(200)
  })

  test('books nothing when a time was taken in the meantime, and can be tried again', async () => {
    const { coursePlanId } = await planCourse()
    await takeTenOClock(saturdays[1])

    const refused = await book(coursePlanId, tenOClock)
    expect(refused.status).toBe(409)
    expect(refused.body.error).toContain('Session 2')
    expect(await Appointment.count()).toBe(1)

    const times = [tenOClock[0], iso(saturdays[1], '12:00'), tenOClock[2]]
    expect((await book(coursePlanId, times)).status).toBe(200)
  })

  test('answers 404 for an unknown plan', async () => {
    expect((await api.get('/api/courses/plans/999999')).status).toBe(404)
    expect((await book(999999, tenOClock)).status).toBe(404)
  })
})
