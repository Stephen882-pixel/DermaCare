import request from 'supertest'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import { Appointment } from '../src/modules/appointments/models/appointment.model.ts'
import { tools } from '../src/modules/assistant/tools/index.ts'
import { PaymentRequest } from '../src/modules/bills/models/payment-request.model.ts'
import { Payment } from '../src/modules/bills/models/payment.model.ts'
import { Patient } from '../src/modules/patients/index.ts'
import { emptyTables } from './empty-tables.ts'
import { logIn } from './log-in.ts'

const api = request.agent(app)
let billId: number

async function plan(amountKes?: number) {
  const tool = tools.find(({ name }) => name === 'plan_payment_request')!
  const result = await tool.run({ billId, amountKes }, { userId: 1 })
  return result as { paymentRequestId: number }
}
const get = async (id: number) => (await api.get(`/api/payment-requests/${id}`)).body
const send = (id: number) => api.post(`/api/payment-requests/${id}/send`)
const pay = (amount: number) =>
  api.post(`/api/bills/${billId}/payments`).send({ method: 'cash', amount })

beforeAll(async () => {
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(async () => {
  await emptyTables()
  const daniel = await Patient.create({
    name: 'Daniel Maina',
    phone: '+254700000002',
    dateOfBirth: '1981-07-02',
    payer: 'sha',
  })
  const visit = await Appointment.create({
    patientId: daniel.id,
    practitionerId: 3,
    serviceId: 4,
    startsAt: new Date('2026-12-07T10:00:00+03:00'),
    endsAt: new Date('2026-12-07T10:45:00+03:00'),
    status: 'to_pay',
  })
  billId = (await api.post('/api/bills').send({ appointmentId: visit.id })).body.id
})
afterAll(() => sequelize.close())

test('asks for everything that is left, and takes nothing before it is sent', async () => {
  const result = await plan()
  expect(result).toMatchObject({
    status: 'prepared, nothing was sent or paid yet',
    patient: 'Daniel Maina',
    phone: '+254 700 000 002',
    amountKes: 4800,
    leftToPayAfterwardsKes: 0,
  })
  expect(await Payment.count()).toBe(0)

  const { body } = await send(result.paymentRequestId)
  expect(body).toMatchObject({
    status: 'paid',
    left: 0,
    reference: expect.stringMatching(/^SIM/),
  })
  const bill = (await api.get(`/api/bills/${billId}`)).body
  expect(bill).toMatchObject({ left: 0, payments: [{ method: 'mpesa', amount: 4800 }] })
})

test('takes the money once, when the button is pressed twice', async () => {
  const { paymentRequestId: id } = await plan(2000)
  const responses = await Promise.all([send(id), send(id)])

  expect(responses.map(({ status }) => status).sort()).toEqual([200, 409])
  expect((await send(id)).body.error).toBe('This payment request is paid')
  expect(await Payment.count()).toBe(1)
  expect(await get(id)).toMatchObject({ status: 'paid', amount: 2000, left: 2800 })
})

test('only the newest request for a bill can be sent', async () => {
  const { paymentRequestId: older } = await plan()
  const { paymentRequestId: newer } = await plan(1000)

  expect((await get(older)).status).toBe('outdated')
  expect((await send(older)).status).toBe(409)
  expect((await send(newer)).status).toBe(200)
})

test('is out of date when the patient paid in the meantime', async () => {
  const { paymentRequestId } = await plan()
  await pay(1000)

  expect((await get(paymentRequestId)).status).toBe('outdated')
  expect((await send(paymentRequestId)).body.error).toBe('This payment request is outdated')
  expect(await Payment.count()).toBe(1)
})

test('refuses more than what is left, and a bill that is paid', async () => {
  await expect(plan(5000)).rejects.toThrow('Only KES 4,800 is left to pay')
  await pay(4800)
  await expect(plan()).rejects.toThrow('already paid')
  expect(await PaymentRequest.count()).toBe(0)
  expect((await send(999999)).status).toBe(404)
})
