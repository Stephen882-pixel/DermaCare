import { addDays, clinicToday } from '@dermacare/shared'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import { Activity } from '../src/modules/activity/models/activity.model.ts'
import { Appointment } from '../src/modules/appointments/models/appointment.model.ts'
import { Patient } from '../src/modules/patients/index.ts'
import { at, next } from './clinic-dates.ts'
import { emptyTables } from './empty-tables.ts'
import { answerWith, fakeDeepSeek, seenRequests } from './fake-deepseek.ts'
import { logIn } from './log-in.ts'

const kamau = 1
const review = 2
const monday = next(1)

const api = request.agent(app)
let wanjiru: Patient
let conversationId: number

async function say(text: string, name: string, input: object) {
  answerWith({ calls: [{ name, input }] }, { pieces: ['Done or not.'] })
  await api.post(`/api/chat/${conversationId}/messages`).send({ text })
  const result = seenRequests.at(-1)!.messages.findLast(({ role }) => role === 'tool')!
  return JSON.parse(result.content)
}

const createBooking = (date: string, time: string) =>
  Appointment.create({
    patientId: wanjiru.id,
    practitionerId: kamau,
    serviceId: review,
    startsAt: new Date(at(date, time)),
    endsAt: new Date(at(date, time.replace(':00', ':15'))),
  })
const listActivities = async () =>
  (await Activity.findAll({ order: ['id'] })).map(({ action, byAssistant, userId }) => [
    action,
    byAssistant,
    userId,
  ])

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

describe('booking', () => {
  const booking = () => ({
    patientId: wanjiru.id,
    serviceId: review,
    practitionerId: kamau,
    date: monday,
    time: '10:00',
  })

  test('books at once, and the log says that the assistant did it', async () => {
    const result = await say('Book Wanjiru', 'book_appointment', booking())

    expect(result.booked).toMatchObject({
      with: 'Dr. Njeri Kamau',
      starts: `Mon ${monday} 10:00`,
      status: 'booked',
    })
    expect(await Appointment.count()).toBe(1)
    expect(await listActivities()).toEqual([['appointment.booked', true, 1]])
  })

  test('books one time per patient in an answer, so a series needs a plan', async () => {
    const calls = ['10:00', '11:00'].map((time) => ({
      name: 'book_appointment',
      input: { ...booking(), time },
    }))
    answerWith({ calls }, { pieces: ['Hm.'] })
    await api.post(`/api/chat/${conversationId}/messages`).send({ text: 'Book two' })

    const result = seenRequests.at(-1)!.messages.findLast(({ role }) => role === 'tool')!
    expect(JSON.parse(result.content).error).toContain('Only one at a time')
    expect(await Appointment.count()).toBe(1)
  })

  test('follows the same rules as the website', async () => {
    await createBooking(monday, '10:00')
    const sunday = addDays(monday, 6)

    expect(await say('Book', 'book_appointment', booking())).toEqual({
      error: 'The practitioner already has a booking at that time',
    })
    expect(await say('Book', 'book_appointment', { ...booking(), date: sunday })).toEqual({
      error: 'Dr. Njeri Kamau is not working at that time',
    })
    const past = await say('Book', 'book_appointment', { ...booking(), date: '2020-01-06' })
    expect(past.error).toContain('Choose a time in the future')
    expect(await Appointment.count()).toBe(1)
  })
})

describe('cancelling', () => {
  test('waits for an answer of the user, whatever the model does', async () => {
    const booking = await createBooking(monday, '10:00')
    const input = { bookingId: booking.id }

    const first = await say('Cancel it', 'cancel_appointment', input)
    expect(first.notDoneYet).toContain('Ask the user')
    expect(first.details).toMatchObject({ starts: `Mon ${monday} 10:00` })
    expect((await booking.reload()).status).toBe('booked')

    const second = await say('Yes', 'cancel_appointment', input)
    expect(second.cancelled).toMatchObject({ status: 'cancelled' })
    expect((await booking.reload()).status).toBe('cancelled')
  })

  test('cannot be confirmed by the model itself in the same answer', async () => {
    const booking = await createBooking(monday, '10:00')
    const call = { name: 'cancel_appointment', input: { bookingId: booking.id } }
    answerWith({ calls: [call] }, { calls: [call, call] }, { pieces: ['Cancelled!'] })
    await api.post(`/api/chat/${conversationId}/messages`).send({ text: 'Cancel it' })

    expect((await booking.reload()).status).toBe('booked')
  })

  test('handles one booking per answer, so several patients need a plan', async () => {
    const first = await createBooking(monday, '10:00')
    const second = await createBooking(monday, '11:00')
    const calls = [first, second].map(({ id }) => ({
      name: 'cancel_appointment',
      input: { bookingId: id },
    }))
    for (const text of ['Cancel both', 'Yes, both']) {
      answerWith({ calls }, { pieces: ['Hm.'] })
      await api.post(`/api/chat/${conversationId}/messages`).send({ text })
    }

    const results = seenRequests.at(-1)!.messages.filter(({ role }) => role === 'tool')
    expect(JSON.parse(results.at(-1)!.content).error).toContain('Only one at a time')
    expect(await Appointment.count({ where: { status: 'cancelled' } })).toBe(1)
  })

  test('asks again for another booking, and after talking about something else', async () => {
    const first = await createBooking(monday, '10:00')
    const second = await createBooking(monday, '11:00')
    await say('Cancel the first', 'cancel_appointment', { bookingId: first.id })
    const other = await say('Yes', 'cancel_appointment', { bookingId: second.id })
    expect(other.notDoneYet).toBeDefined()

    await say('Who is waiting?', 'get_waiting_room', {})
    const later = await say('Yes', 'cancel_appointment', { bookingId: second.id })
    expect(later.notDoneYet).toBeDefined()
    expect(await Appointment.count({ where: { status: 'cancelled' } })).toBe(0)
  })

  test('says at once when it is not possible', async () => {
    const booking = await createBooking(monday, '10:00')
    await booking.update({ status: 'waiting' })

    expect(await say('Cancel', 'cancel_appointment', { bookingId: booking.id })).toEqual({
      error: 'This booking can no longer be cancelled',
    })
  })
})

describe('registering a patient', () => {
  const zawadi = {
    name: 'Zawadi Kendi',
    phone: '0700 000 099',
    dateOfBirth: '1990-04-02',
    payer: 'sha',
  }

  test('waits for a yes, also when the model writes the phone number differently', async () => {
    const first = await say('Register Zawadi', 'register_patient', zawadi)
    expect(first).toMatchObject({
      notDoneYet: expect.any(String),
      details: { phone: '+254 700 000 099', alreadyRegisteredAndAlike: [] },
    })
    expect(await Patient.count()).toBe(1)

    const second = await say('Yes', 'register_patient', { ...zawadi, phone: '+254700000099' })
    expect(second).toEqual({ registered: 'Zawadi Kendi', patientId: expect.any(Number) })
    expect(await Patient.count()).toBe(2)
  })

  test('points out someone with the same phone number', async () => {
    const input = { ...zawadi, phone: '0700 000 001' }
    const { details } = await say('Register Zawadi', 'register_patient', input)

    expect(details.alreadyRegisteredAndAlike).toEqual([
      `Wanjiru Njoroge, +254 700 000 001 (patientId ${wanjiru.id})`,
    ])
  })

  test('explains wrong details before asking', async () => {
    const result = await say('Register', 'register_patient', { ...zawadi, phone: '12' })

    expect(result.error).toContain('Use a number like 0700 000 001')
  })
})

test('checking in works only on the day itself', async () => {
  const today = await Appointment.create({
    patientId: wanjiru.id,
    practitionerId: kamau,
    serviceId: review,
    startsAt: new Date(),
    endsAt: new Date(Date.now() + 15 * 60 * 1000),
  })
  const later = await createBooking(addDays(clinicToday(), 14), '10:00')

  expect(await say('She is here', 'check_in', { bookingId: today.id })).toMatchObject({
    checkedIn: { status: 'waiting in the waiting room' },
  })
  expect(await say('And this one', 'check_in', { bookingId: later.id })).toEqual({
    error: 'This booking is not for today',
  })
})

test('adding to a bill gives back the new amounts', async () => {
  const visit = await createBooking(addDays(clinicToday(), -7), '10:00')
  await visit.update({ status: 'to_pay' })
  const { id: billId } = (await api.post('/api/bills').send({ appointmentId: visit.id })).body

  expect(await say('Add it', 'add_bill_item', { billId, serviceId: 6 })).toMatchObject({
    bill: { totalKes: 3500, leftToPayKes: 3500 },
  })
})

test('the log does not blame the assistant for what the receptionist does', async () => {
  const booking = await createBooking(monday, '10:00')
  await api.post(`/api/appointments/${booking.id}/cancel`)

  expect(await listActivities()).toEqual([['appointment.cancelled', false, 1]])
})
