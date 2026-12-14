import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { app } from '../../../app.ts'
import { sequelize } from '../../../database/sequelize.ts'
import { Appointment } from '../../appointments/models/appointment.model.ts'
import { Patient } from '../../patients/index.ts'
import { emptyTables } from '../../../../testing/empty-tables.ts'
import { logIn } from '../../../../testing/log-in.ts'

const otieno = 2
const review = 2

const api = request.agent(app)
let brian: Patient
let booking: Appointment

const draft = () => api.get(`/api/appointments/${booking.id}/message`)
const send = (text: string) => api.post(`/api/appointments/${booking.id}/message`).send({ text })
const getMessages = async (query: object = {}) => (await api.get('/api/messages').query(query)).body

beforeAll(async () => {
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(async () => {
  await emptyTables()
  brian = await Patient.create({
    name: 'Brian Odhiambo',
    phone: '+254700000003',
    dateOfBirth: '2016-05-09',
    payer: 'private',
  })
  booking = await Appointment.create({
    patientId: brian.id,
    practitionerId: otieno,
    serviceId: review,
    startsAt: new Date('2030-01-14T10:00:00+03:00'),
    endsAt: new Date('2030-01-14T10:15:00+03:00'),
  })
})
afterAll(() => sequelize.close())

test('shows the text before anything is sent', async () => {
  const response = await draft()

  expect(response.status).toBe(200)
  expect(response.body).toEqual({
    kind: 'booked',
    phone: '+254700000003',
    text: 'DermaCare: Brian Odhiambo is booked with Dr. Samuel Otieno on 14 Jan at 10:00.',
  })
  expect(await getMessages()).toEqual([])
})

test('sends the text that was approved, and keeps it in the log', async () => {
  const response = await send('Please come 5 minutes early.')

  expect(response.status).toBe(201)
  expect(response.body).toEqual({
    id: expect.any(Number),
    appointmentId: booking.id,
    kind: 'booked',
    patient: { id: brian.id, name: 'Brian Odhiambo' },
    phone: '+254700000003',
    text: 'Please come 5 minutes early.',
    sentAt: expect.any(String),
  })
  expect(await getMessages()).toEqual([response.body])
  expect(await getMessages({ patientId: 999999 })).toEqual([])
})

test('tells a patient who already had a message that the booking has changed', async () => {
  await send('First message')
  await booking.update({
    startsAt: new Date('2030-01-15T14:30:00+03:00'),
    endsAt: new Date('2030-01-15T14:45:00+03:00'),
  })

  expect((await draft()).body).toMatchObject({
    kind: 'moved',
    text: 'DermaCare: the booking of Brian Odhiambo has changed. It is now on 15 Jan at 14:30 with Dr. Samuel Otieno.',
  })
})

test('tells the patient about a cancellation', async () => {
  await booking.update({ status: 'cancelled' })

  expect((await draft()).body).toMatchObject({
    kind: 'cancelled',
    text: 'DermaCare: the booking of Brian Odhiambo on 14 Jan at 10:00 is cancelled.',
  })
})

test('refuses an empty text, a started visit and an unknown booking', async () => {
  expect((await send(' ')).status).toBe(400)
  await booking.update({ status: 'waiting' })
  expect((await send('Hello')).status).toBe(409)
  expect((await api.get('/api/appointments/999999/message')).status).toBe(404)
})

describe('one text to several patients', () => {
  const sendAll = (appointmentIds: number[], text = 'DermaCare: we are running late.') =>
    api.post('/api/messages').send({ appointmentIds, text })
  let other: Appointment

  beforeEach(async () => {
    const achieng = await Patient.create({
      name: 'Achieng Odhiambo',
      phone: '+254700000004',
      dateOfBirth: '1988-12-25',
      payer: 'private',
    })
    other = await Appointment.create({
      patientId: achieng.id,
      practitionerId: otieno,
      serviceId: review,
      startsAt: new Date('2030-01-14T11:00:00+03:00'),
      endsAt: new Date('2030-01-14T11:15:00+03:00'),
      status: 'waiting',
    })
  })

  test('shows who gets it, and sends it to each of them', async () => {
    const path = `/api/messages/recipients?appointmentIds=${booking.id},${other.id}`
    expect((await api.get(path)).body).toMatchObject([
      { patient: { name: 'Brian Odhiambo' }, phone: '+254700000003' },
      { patient: { name: 'Achieng Odhiambo' }, phone: '+254700000004' },
    ])
    expect(await getMessages()).toEqual([])

    const response = await sendAll([booking.id, other.id])
    expect(response.status).toBe(201)
    expect(response.body).toHaveLength(2)
    expect(await getMessages()).toMatchObject([{ kind: 'other' }, { kind: 'other' }])
  })

  test('sends it once to someone with two bookings', async () => {
    await other.update({ patientId: brian.id })

    expect((await sendAll([booking.id, other.id])).body).toHaveLength(1)
  })

  test('sends nothing when one booking is unknown or the text is not possible', async () => {
    expect((await sendAll([booking.id, 999999])).status).toBe(404)
    expect((await sendAll([booking.id], ' ')).status).toBe(400)
    expect((await sendAll([booking.id], 'x'.repeat(321))).status).toBe(400)
    expect((await sendAll([])).status).toBe(400)
    expect(await getMessages()).toEqual([])
  })

  test('does not make the next confirmation speak of a change', async () => {
    await sendAll([booking.id])

    expect((await draft()).body.kind).toBe('booked')
  })
})
