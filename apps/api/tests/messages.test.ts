import request from 'supertest'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import { Appointment } from '../src/modules/appointments/models/appointment.model.ts'
import { Patient } from '../src/modules/patients/index.ts'
import { emptyTables } from './empty-tables.ts'
import { logIn } from './log-in.ts'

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
