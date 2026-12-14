import { addMinutes, type AppointmentStatus } from '@dermacare/shared'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { app } from '../../../app.ts'
import { sequelize } from '../../../database/sequelize.ts'
import { Appointment } from '../../appointments/models/appointment.model.ts'
import { Bill } from '../../bills/models/bill.model.ts'
import { Payment } from '../../bills/models/payment.model.ts'
import { Patient } from '../../patients/index.ts'
import { at } from '../../../../testing/clinic-dates.ts'
import { emptyTables } from '../../../../testing/empty-tables.ts'
import { logIn } from '../../../../testing/log-in.ts'

const kamau = 1
const otieno = 2
const review = 2
const monday = '2026-11-02'
const tuesday = '2026-11-03'

const api = request.agent(app)
let wanjiru: Patient
let daniel: Patient

async function addVisit(
  patient: Patient,
  startsAt: Date,
  options: { status: AppointmentStatus; practitionerId?: number; waited?: number },
) {
  const { status, practitionerId = otieno, waited } = options
  return Appointment.create({
    patientId: patient.id,
    practitionerId,
    serviceId: review,
    startsAt,
    endsAt: addMinutes(startsAt, 15),
    status,
    checkedInAt: waited === undefined ? null : startsAt,
    calledInAt: waited === undefined ? null : addMinutes(startsAt, waited),
  })
}

const getOverview = (from: string, to: string) => api.get('/api/overview').query({ from, to })

beforeAll(async () => {
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(async () => {
  await emptyTables()
  const details = { phone: '+254700000001', dateOfBirth: '1990-01-01', payer: 'self' } as const
  wanjiru = await Patient.create({ ...details, name: 'Wanjiru Njoroge' })
  daniel = await Patient.create({ ...details, name: 'Daniel Maina' })
})
afterAll(() => sequelize.close())

test('adds up the numbers per day and per practitioner', async () => {
  const visit = await addVisit(wanjiru, new Date(at(monday, '09:00')), {
    status: 'done',
    waited: 10,
  })
  await addVisit(daniel, new Date(at(monday, '10:00')), {
    status: 'to_pay',
    practitionerId: kamau,
    waited: 25,
  })
  await addVisit(daniel, new Date(at(tuesday, '10:00')), { status: 'missed' })
  const bill = await Bill.create({ patientId: wanjiru.id, appointmentId: visit.id, payer: 'self' })
  await Payment.create({
    billId: bill.id,
    method: 'cash',
    amount: 2000,
    reference: null,
    createdAt: new Date(at(tuesday, '00:30')),
  })

  const response = await getOverview(monday, tuesday)
  expect(response.status).toBe(200)
  expect(response.body.total).toEqual({
    patientsSeen: 2,
    averageWaitMinutes: 18,
    missed: 1,
    collected: 2000,
  })
  expect(response.body.days).toEqual([
    { date: monday, patientsSeen: 2, averageWaitMinutes: 18, missed: 0, collected: 0 },
    { date: tuesday, patientsSeen: 0, averageWaitMinutes: null, missed: 1, collected: 2000 },
  ])
  expect(response.body.practitioners.slice(0, 2)).toEqual([
    {
      id: kamau,
      name: 'Dr. Njeri Kamau',
      patientsSeen: 1,
      averageWaitMinutes: 25,
      missed: 0,
      collected: 0,
    },
    {
      id: otieno,
      name: 'Dr. Samuel Otieno',
      patientsSeen: 1,
      averageWaitMinutes: 10,
      missed: 1,
      collected: 2000,
    },
  ])
})

test('lists who missed a booking and has no new one', async () => {
  const missed = await addVisit(wanjiru, new Date(at(monday, '09:00')), { status: 'missed' })
  await addVisit(daniel, new Date(at(monday, '10:00')), { status: 'missed' })
  await addVisit(daniel, new Date(at('2026-12-01', '10:00')), { status: 'booked' })
  await addVisit(wanjiru, new Date(at('2026-12-01', '11:00')), { status: 'cancelled' })

  const { body } = await getOverview(monday, tuesday)
  expect(body.missedWithoutNewBooking).toMatchObject([
    {
      id: missed.id,
      status: 'missed',
      patient: { name: 'Wanjiru Njoroge', phone: '+254700000001' },
    },
  ])
})

test('refuses a period longer than 31 days', async () => {
  expect((await getOverview('2026-11-01', '2026-12-01')).status).toBe(200)
  expect((await getOverview('2026-11-01', '2026-12-02')).status).toBe(400)
})
