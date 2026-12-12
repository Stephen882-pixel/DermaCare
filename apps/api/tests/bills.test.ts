import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import { Activity } from '../src/modules/activity/models/activity.model.ts'
import { Appointment } from '../src/modules/appointments/models/appointment.model.ts'
import { Bill } from '../src/modules/bills/models/bill.model.ts'
import { Patient } from '../src/modules/patients/index.ts'
import { emptyTables } from './empty-tables.ts'
import { logIn } from './log-in.ts'

const hassan = 3
const moleRemoval = 4
const woundCheck = 6
const laser = 7

const api = request.agent(app)
let daniel: Patient
let visit: Appointment

const createBill = (appointmentId = visit.id) => api.post('/api/bills').send({ appointmentId })

const addItem = (billId: number, serviceId: number) =>
  api.post(`/api/bills/${billId}/items`).send({ serviceId })

beforeAll(async () => {
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(async () => {
  await emptyTables()
  daniel = await Patient.create({
    name: 'Daniel Maina',
    phone: '+254700000002',
    dateOfBirth: '1981-07-02',
    payer: 'sha',
  })
  visit = await Appointment.create({
    patientId: daniel.id,
    practitionerId: hassan,
    serviceId: moleRemoval,
    startsAt: new Date('2026-12-07T10:00:00+03:00'),
    endsAt: new Date('2026-12-07T10:45:00+03:00'),
    status: 'to_pay',
  })
})
afterAll(() => sequelize.close())

describe('POST /api/bills', () => {
  test('builds a bill from the visit and splits it with the insurance', async () => {
    const response = await createBill()

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      id: expect.any(Number),
      appointmentId: visit.id,
      createdAt: expect.any(String),
      patient: { id: daniel.id, name: 'Daniel Maina', phone: '+254700000002' },
      visit: {
        startsAt: '2026-12-07T07:00:00.000Z',
        practitioner: { id: hassan, name: 'Dr. Farida Hassan' },
        service: { id: moleRemoval, name: 'Mole removal' },
      },
      payer: 'sha',
      items: [
        {
          id: expect.any(Number),
          service: { id: moleRemoval, name: 'Mole removal' },
          price: 12000,
          insurancePays: 7200,
        },
      ],
      payments: [],
      total: 12000,
      insurancePays: 7200,
      patientPays: 4800,
      paid: 0,
      left: 4800,
    })
  })

  test.each([
    ['self', 0, 12000],
    ['private', 9600, 2400],
  ] as const)('works out the share for %s', async (payer, insurancePays, patientPays) => {
    await daniel.update({ payer })

    expect((await createBill()).body).toMatchObject({ insurancePays, patientPays })
  })

  test('makes one bill per visit, also when two requests arrive together', async () => {
    const responses = await Promise.all([createBill(), createBill()])

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409])
  })

  test('refuses a visit that is not finished', async () => {
    await visit.update({ status: 'with_doctor' })

    expect((await createBill()).status).toBe(409)
    expect((await createBill(999999)).status).toBe(404)
  })

  test('keeps the payer when the patient changes insurance later', async () => {
    const { id } = (await createBill()).body
    await daniel.update({ payer: 'self' })

    expect((await api.get(`/api/bills/${id}`)).body.payer).toBe('sha')
  })
})

describe('the items of a bill', () => {
  let billId: number
  let firstItemId: number

  beforeEach(async () => {
    const { body } = await createBill()
    billId = body.id
    firstItemId = body.items[0].id
  })

  test('can be added, and insurance pays nothing for a laser session', async () => {
    await addItem(billId, woundCheck)
    const response = await addItem(billId, laser)

    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({
      items: [{ insurancePays: 7200 }, { insurancePays: 900 }, { insurancePays: 0 }],
      total: 21500,
      insurancePays: 8100,
      patientPays: 13400,
    })
  })

  test('can be removed, except the last one', async () => {
    const { items } = (await addItem(billId, woundCheck)).body
    const response = await api.delete(`/api/bills/${billId}/items/${firstItemId}`)

    expect(response.body).toMatchObject({ items: [{ id: items[1].id }], total: 1500 })
    expect((await api.delete(`/api/bills/${billId}/items/${items[1].id}`)).status).toBe(409)
    expect((await api.delete(`/api/bills/${billId}/items/999999`)).status).toBe(404)
  })

  test('are refused for an unknown bill or service', async () => {
    expect((await addItem(999999, laser)).status).toBe(404)
    expect((await addItem(billId, 999999)).status).toBe(404)
  })

  test('are recorded in the activity log', async () => {
    await addItem(billId, laser)
    await api.delete(`/api/bills/${billId}/items/${firstItemId}`)

    const activities = await Activity.findAll({ order: ['id'] })
    expect(activities.map(({ action }) => action)).toEqual([
      'bill.created',
      'bill.item_added',
      'bill.item_removed',
    ])
  })
})

test('GET /api/bills/unbilled lists finished visits until they have a bill', async () => {
  const unbilled = async () => (await api.get('/api/bills/unbilled')).body

  expect(await unbilled()).toMatchObject([{ id: visit.id, service: { name: 'Mole removal' } }])
  await createBill()
  expect(await unbilled()).toEqual([])
})

test('GET /api/bills lists the newest bill first', async () => {
  const { id: today } = (await createBill()).body
  const other = await Appointment.create({
    patientId: daniel.id,
    practitionerId: hassan,
    serviceId: woundCheck,
    startsAt: new Date('2026-12-01T10:00:00+03:00'),
    endsAt: new Date('2026-12-01T10:15:00+03:00'),
    status: 'to_pay',
  })
  const { id: older } = (await createBill(other.id)).body
  await Bill.update({ createdAt: new Date('2026-12-01T08:00:00Z') }, { where: { id: older } })

  const bills = (await api.get('/api/bills')).body
  expect(bills.map(({ id }: { id: number }) => id)).toEqual([today, older])
})

test('GET /api/bills lists bills, for everyone or for one patient', async () => {
  const { id } = (await createBill()).body
  const list = async (query: object) => (await api.get('/api/bills').query(query)).body

  expect(await list({})).toMatchObject([{ id }])
  expect(await list({ patientId: daniel.id })).toMatchObject([{ id }])
  expect(await list({ patientId: 999999 })).toEqual([])
  expect(await list({ appointmentId: visit.id })).toMatchObject([{ id }])
  expect(await list({ appointmentId: 999999 })).toEqual([])
})

describe('POST /api/bills/:id/payments', () => {
  let billId: number

  const pay = (method: string, amount: number) =>
    api.post(`/api/bills/${billId}/payments`).send({ method, amount })

  beforeEach(async () => {
    billId = (await createBill()).body.id
  })

  test('takes a payment in parts and finishes the visit when nothing is left', async () => {
    const first = await pay('cash', 900)

    expect(first.status).toBe(201)
    expect(first.body).toMatchObject({ paid: 900, left: 3900 })
    expect((await visit.reload()).status).toBe('to_pay')

    const second = await pay('mpesa', 3900)
    expect(second.body).toMatchObject({
      payments: [
        { method: 'cash', amount: 900, reference: null },
        { method: 'mpesa', amount: 3900, reference: expect.stringMatching(/^SIM/) },
      ],
      paid: 4800,
      left: 0,
    })
    expect((await visit.reload()).status).toBe('done')
  })

  test('refuses more than what is left', async () => {
    const response = await pay('card', 4801)

    expect(response.status).toBe(409)
    expect(response.body.error).toBe('Only KES 4,800 is left to pay')
  })

  test('takes the money once when two requests arrive together', async () => {
    const responses = await Promise.all([pay('cash', 4800), pay('cash', 4800)])

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409])
    expect((await api.get(`/api/bills/${billId}`)).body).toMatchObject({ paid: 4800, left: 0 })
  })

  test.each([
    ['amount', 'cash', 0, 'Enter an amount in whole shillings'],
    ['amount', 'cash', 10.5, 'Enter an amount in whole shillings'],
    ['method', 'cheque', 100, 'Choose how the patient pays'],
  ])('refuses a wrong %s', async (field, method, amount, message) => {
    const response = await pay(method, amount)

    expect(response.status).toBe(400)
    expect(response.body.fields).toEqual({ [field]: [message] })
  })

  test('closes the bill for changes once it is paid', async () => {
    await pay('cash', 4800)

    expect((await addItem(billId, woundCheck)).status).toBe(409)
    expect((await pay('cash', 1)).status).toBe(409)
  })

  test('refuses to remove an item when more than the rest is already paid', async () => {
    const { items } = (await addItem(billId, woundCheck)).body
    await pay('cash', 1000)
    const response = await api.delete(`/api/bills/${billId}/items/${items[0].id}`)

    expect(response.status).toBe(409)
    expect((await api.get(`/api/bills/${billId}`)).body.items).toHaveLength(2)
  })

  test('finishes the visit when removing an item leaves nothing to pay', async () => {
    const { items } = (await addItem(billId, woundCheck)).body
    await pay('cash', 4800)
    const response = await api.delete(`/api/bills/${billId}/items/${items[1].id}`)

    expect(response.body.left).toBe(0)
    expect((await visit.reload()).status).toBe('done')
  })

  test('takes the bill off the unpaid list', async () => {
    const unpaid = async () => (await api.get('/api/bills').query({ unpaid: true })).body

    expect(await unpaid()).toMatchObject([{ id: billId }])
    await pay('cash', 4800)
    expect(await unpaid()).toEqual([])
  })
})
