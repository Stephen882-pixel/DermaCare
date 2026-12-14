import { addDays, type PlanDto, type SlotDto } from '@dermacare/shared'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { app } from '../../../app.ts'
import { sequelize } from '../../../database/sequelize.ts'
import { Appointment } from '../../appointments/models/appointment.model.ts'
import { Patient } from '../../patients/index.ts'
import { Absence } from '../../practitioners/index.ts'
import { at, next } from '../../../../testing/clinic-dates.ts'
import { emptyTables } from '../../../../testing/empty-tables.ts'
import { logIn } from '../../../../testing/log-in.ts'

const kamau = 1
const otieno = 2
const hassan = 3
const lilian = 4
const consultation = 1
const review = 2
const laser = 7

const monday = next(1)
const tuesday = addDays(monday, 1)
const iso = (date: string, time: string) => new Date(at(date, time)).toISOString()

const api = request.agent(app)
let patients: Patient[]

type BookingOptions = {
  patient?: number
  practitionerId?: number
  serviceId?: number
  minutes?: number
  onlyWithPractitioner?: boolean
}

function book(time: string, options: BookingOptions = {}) {
  const { patient = 0, practitionerId = otieno, serviceId = review, minutes = 15 } = options
  const startsAt = new Date(at(monday, time))
  return Appointment.create({
    patientId: patients[patient].id,
    practitionerId,
    serviceId,
    startsAt,
    endsAt: new Date(startsAt.getTime() + minutes * 60 * 1000),
    onlyWithPractitioner: options.onlyWithPractitioner ?? false,
  })
}

const planAbsence = (changes: object = {}, practitionerId = otieno) =>
  api
    .post(`/api/practitioners/${practitionerId}/absences`)
    .send({ from: monday, to: monday, reason: 'sick', ...changes })

const targets = ({ changes }: PlanDto) =>
  changes.map(({ to }) => to && [to.practitioner.id, to.startsAt])

beforeAll(async () => {
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(async () => {
  await emptyTables()
  patients = await Patient.bulkCreate(
    ['Wanjiru Njoroge', 'Daniel Maina', 'Achieng Odhiambo'].map((name) => ({
      name,
      phone: '+254700000001',
      dateOfBirth: '1990-01-01',
      payer: 'self',
    })),
  )
})
afterAll(() => sequelize.close())

describe('POST /api/practitioners/:id/absences', () => {
  test('plans the same time with a colleague, and moves nothing yet', async () => {
    const booking = await book('10:00')
    const response = await planAbsence()

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      id: expect.any(Number),
      kind: 'absence',
      status: 'open',
      createdAt: expect.any(String),
      approvedAt: null,
      absence: { practitionerId: otieno, from: monday, to: monday, reason: 'sick' },
      changes: [
        {
          id: expect.any(Number),
          appointmentId: booking.id,
          patient: { id: patients[0].id, name: 'Wanjiru Njoroge', phone: '+254700000001' },
          service: { id: review, name: 'Review' },
          onlyWithPractitioner: false,
          from: {
            practitioner: { id: otieno, name: 'Dr. Samuel Otieno' },
            startsAt: iso(monday, '10:00'),
          },
          to: {
            practitioner: { id: kamau, name: 'Dr. Njeri Kamau' },
            startsAt: iso(monday, '10:00'),
          },
          reason: 'Same time with someone else',
          message: expect.stringContaining('It is now on'),
          undoMessage: expect.stringContaining('please ignore our last message'),
        },
      ],
    })
    expect((await api.get(`/api/plans/${response.body.id}`)).body).toEqual(response.body)
    expect((await booking.reload()).practitionerId).toBe(otieno)
  })

  test('only chooses someone who does the service and is free', async () => {
    const consultationOptions = { serviceId: consultation, minutes: 30 }
    await book('10:00', { patient: 1, practitionerId: kamau, ...consultationOptions })
    await book('10:00', consultationOptions)
    await book('14:00', { patient: 2 })
    await book('14:00', { patient: 1, practitionerId: kamau })

    const { body } = await planAbsence()
    expect(targets(body)).toEqual([
      [hassan, iso(monday, '10:00')],
      [kamau, iso(monday, '13:45')],
    ])
  })

  test('never gives two patients the same time', async () => {
    await book('10:00')
    await book('10:15', { patient: 1 })
    await book('10:00', { patient: 2, practitionerId: kamau, serviceId: consultation, minutes: 30 })

    const { body } = await planAbsence()
    expect(targets(body)).toEqual([
      [kamau, iso(monday, '09:45')],
      [kamau, iso(monday, '10:30')],
    ])
  })

  test('keeps a patient with their own doctor, after the absence', async () => {
    await book('10:00', { onlyWithPractitioner: true })
    const { body } = await planAbsence({ to: tuesday })

    expect(targets(body)).toEqual([[otieno, iso(addDays(monday, 2), '10:00')]])
    expect(body.changes[0].reason).toBe('Only wants to see Dr. Samuel Otieno')
  })

  test('waits for the only person who does a service', async () => {
    await book('10:00', { practitionerId: lilian, serviceId: laser, minutes: 45 })

    const { body } = await planAbsence({}, lilian)
    expect(targets(body)).toEqual([[lilian, iso(tuesday, '10:00')]])
  })

  test('leaves out bookings that are cancelled or on another day', async () => {
    await (await book('10:00')).update({ status: 'cancelled' })
    await book('11:00')

    expect((await planAbsence({ from: tuesday, to: tuesday })).body.changes).toEqual([])
    expect((await planAbsence()).body.changes).toHaveLength(1)
  })

  test.each([
    ['from', { from: '2020-01-01', to: '2020-01-01' }],
    ['to', { to: addDays(monday, -1) }],
    ['to', { to: addDays(monday, 31) }],
    ['reason', { reason: 'bored' }],
  ])('refuses a wrong %s', async (field, changes) => {
    expect(Object.keys((await planAbsence(changes)).body.fields)).toContain(field)
  })
})

describe('PATCH /api/plans/:id/changes/:changeId', () => {
  let plan: PlanDto

  const edit = (index: number, practitionerId: number, startsAt: string) =>
    api
      .patch(`/api/plans/${plan.id}/changes/${plan.changes[index].id}`)
      .send({ practitionerId, startsAt })

  beforeEach(async () => {
    await book('10:00')
    await book('11:00', { patient: 1, onlyWithPractitioner: true })
    plan = (await planAbsence()).body
  })

  test('changes one row', async () => {
    const response = await edit(0, kamau, iso(tuesday, '15:00'))

    expect(response.status).toBe(200)
    expect(response.body.changes[0]).toMatchObject({
      to: { practitioner: { id: kamau }, startsAt: iso(tuesday, '15:00') },
      reason: 'Chosen by hand',
    })
    expect(response.body.changes[1]).toEqual(plan.changes[1])
  })

  test.each([
    ['the absent doctor', 0, otieno, iso(monday, '15:00')],
    ['someone who does not do the service', 0, lilian, iso(monday, '15:00')],
    ['a time outside working hours', 0, kamau, iso(monday, '18:00')],
    ['another doctor than the patient wants', 1, kamau, iso(monday, '15:00')],
    ['a time taken by another row', 0, otieno, iso(tuesday, '11:00')],
  ])('refuses %s', async (_case, index, practitionerId, startsAt) => {
    expect((await edit(index, practitionerId, startsAt)).status).toBe(409)
  })

  test('offers only times that are possible within the plan', async () => {
    const find = async (index: number, query: object) => {
      const url = `/api/plans/${plan.id}/changes/${plan.changes[index].id}/slots`
      const { body } = await api.get(url).query({ from: monday, to: tuesday, ...query })
      return body.map((slot: SlotDto) => [slot.practitioner.id, slot.startsAt])
    }

    expect(await find(0, { after: '11:00', before: '11:15' })).toEqual([
      [kamau, iso(monday, '11:00')],
      [kamau, iso(tuesday, '11:00')],
    ])
    expect(await find(0, { practitionerId: otieno, before: '08:15' })).toEqual([
      [otieno, iso(tuesday, '08:00')],
    ])
    expect(await find(1, { practitionerId: kamau, before: '08:15' })).toEqual([
      [otieno, iso(tuesday, '08:00')],
    ])
  })

  test('refuses a plan that is no longer open, or does not exist', async () => {
    await sequelize.query(`UPDATE plans SET status = 'cancelled' WHERE id = ${plan.id}`)

    expect((await edit(0, kamau, iso(tuesday, '15:00'))).status).toBe(409)
    expect((await api.get('/api/plans/999999')).status).toBe(404)
  })
})

test('a confirmed absence leaves no free times and refuses bookings', async () => {
  const absence = {
    practitionerId: otieno,
    fromDate: monday,
    toDate: monday,
    reason: 'sick',
  } as const
  const query = { serviceId: review, practitionerId: otieno, from: monday, to: monday }
  const findSlots = async () => (await api.get('/api/slots').query(query)).body

  await Absence.create(absence)
  expect(await findSlots()).not.toEqual([])

  await Absence.update({ isConfirmed: true }, { where: {} })
  expect(await findSlots()).toEqual([])
  const response = await api.post('/api/appointments').send({
    patientId: patients[0].id,
    practitionerId: otieno,
    serviceId: review,
    startsAt: at(monday, '10:00'),
  })
  expect(response.body.error).toBe('Dr. Samuel Otieno is not working at that time')
})
