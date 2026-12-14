import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { app } from '../../../app.ts'
import { sequelize } from '../../../database/sequelize.ts'
import { Activity } from '../../activity/models/activity.model.ts'
import { Patient } from '../models/patient.model.ts'
import { emptyTables } from '../../../../testing/empty-tables.ts'
import { logIn } from '../../../../testing/log-in.ts'

const wanjiru = {
  name: 'Wanjiru Njoroge',
  phone: '+254700000001',
  dateOfBirth: '1994-03-18',
  payer: 'self',
  notes: 'Prefers Saturdays',
} as const

const daniel = {
  name: 'Daniel Maina',
  phone: '+254700000002',
  dateOfBirth: '1981-07-02',
  payer: 'sha',
} as const

const api = request.agent(app)

beforeAll(async () => {
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(emptyTables)
afterAll(() => sequelize.close())

describe('POST /api/patients', () => {
  test('registers a patient', async () => {
    const response = await api.post('/api/patients').send(wanjiru)

    expect(response.status).toBe(201)
    expect(response.body).toEqual({ id: expect.any(Number), family: [], ...wanjiru })
  })

  test('stores a local phone number in the international form', async () => {
    const response = await api.post('/api/patients').send({ ...daniel, phone: '0700 000 002' })

    expect(response.body).toMatchObject({ phone: '+254700000002', notes: '' })
  })

  test.each([
    ['name', ' ', 'Enter a name'],
    ['phone', '12345', 'Use a number like 0700 000 001 or +254 700 000 001'],
    ['dateOfBirth', '2999-01-01', 'Date of birth cannot be in the future'],
    ['dateOfBirth', '1994-02-30', 'Enter a date of birth'],
    ['payer', 'credit', 'Choose how the patient pays'],
  ])('refuses %s "%s"', async (field, value, message) => {
    const response = await api.post('/api/patients').send({ ...wanjiru, [field]: value })

    expect(response.status).toBe(400)
    expect(response.body.fields).toEqual({ [field]: [message] })
  })
})

describe('GET /api/patients', () => {
  beforeEach(() => Patient.bulkCreate([wanjiru, daniel]))

  test.each([
    ['part of a name', 'njor', ['Wanjiru Njoroge']],
    ['a local phone number', '0700 000 002', ['Daniel Maina']],
    ['an international phone number', '+254 700 000 001', ['Wanjiru Njoroge']],
    ['nothing', '', ['Daniel Maina', 'Wanjiru Njoroge']],
    ['a wildcard', '%', []],
    ['a name with a digit', 'Daniel 2', []],
  ])('searches by %s', async (_case, search, names) => {
    const response = await api.get('/api/patients').query({ search })

    expect(response.body.map((patient: Patient) => patient.name)).toEqual(names)
  })

  test('leaves out the date of birth and notes', async () => {
    const response = await api.get('/api/patients').query({ search: 'wanjiru' })

    expect(response.body).toEqual([
      { id: expect.any(Number), name: wanjiru.name, phone: wanjiru.phone, family: [] },
    ])
  })
})

describe('GET and PATCH /api/patients/:id', () => {
  let url: string

  beforeEach(async () => {
    const patient = await Patient.create(wanjiru)
    url = `/api/patients/${patient.id}`
  })

  test('shows the whole patient', async () => {
    const response = await api.get(url)

    expect(response.body).toMatchObject(wanjiru)
  })

  test('changes only the fields that were sent', async () => {
    const response = await api.patch(url).send({ payer: 'private' })

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ ...wanjiru, payer: 'private' })
    expect((await api.get(url)).body).toEqual(response.body)
  })

  test('cannot change the id', async () => {
    const response = await api.patch(url).send({ id: 999 })

    expect(url).toBe(`/api/patients/${response.body.id}`)
  })

  test.each([
    ['999999', 404],
    ['abc', 400],
    ['99999999999', 400],
  ])('answers for id %s with %i', async (id, status) => {
    expect((await api.get(`/api/patients/${id}`)).status).toBe(status)
    expect((await api.patch(`/api/patients/${id}`).send({})).status).toBe(status)
  })
})

describe('POST /api/patients/:id/family', () => {
  let mother: Patient
  let son: Patient

  const link = (patientId: number, body: object) =>
    api.post(`/api/patients/${patientId}/family`).send(body)

  beforeEach(async () => {
    mother = await Patient.create({ ...wanjiru, name: 'Achieng Odhiambo' })
    son = await Patient.create({ ...wanjiru, name: 'Brian Otieno' })
    await Patient.create(daniel)
  })

  test('links both patients to each other', async () => {
    const response = await link(mother.id, { relativeId: son.id, relationship: 'child' })

    expect(response.status).toBe(201)
    expect(response.body.family).toEqual([
      { id: son.id, name: 'Brian Otieno', relationship: 'child' },
    ])
    expect((await api.get(`/api/patients/${son.id}`)).body.family).toEqual([
      { id: mother.id, name: 'Achieng Odhiambo', relationship: 'parent' },
    ])
  })

  test('finds a child by the name of the mother', async () => {
    await link(mother.id, { relativeId: son.id, relationship: 'child' })
    const response = await api.get('/api/patients').query({ search: 'achieng' })

    expect(response.body).toMatchObject([
      { name: 'Achieng Odhiambo', family: [{ relationship: 'child' }] },
      { name: 'Brian Otieno', family: [{ name: 'Achieng Odhiambo', relationship: 'parent' }] },
    ])
  })

  test('corrects the relationship when linked again', async () => {
    await link(mother.id, { relativeId: son.id, relationship: 'spouse' })
    const response = await link(son.id, { relativeId: mother.id, relationship: 'parent' })

    expect(response.body.family).toMatchObject([{ relationship: 'parent' }])
    expect((await api.get(`/api/patients/${mother.id}`)).body.family).toMatchObject([
      { relationship: 'child' },
    ])
  })

  test('refuses a link to the same patient', async () => {
    const response = await link(son.id, { relativeId: son.id, relationship: 'sibling' })

    expect(response.status).toBe(400)
  })

  test('refuses a patient who does not exist', async () => {
    expect((await link(son.id, { relativeId: 999999, relationship: 'child' })).status).toBe(404)
    expect((await link(999999, { relativeId: son.id, relationship: 'child' })).status).toBe(404)
  })

  test('refuses an unknown relationship', async () => {
    const response = await link(mother.id, { relativeId: son.id, relationship: 'boss' })

    expect(Object.keys(response.body.fields)).toEqual(['relationship'])
  })
})

test('family members always come in the same order', async () => {
  const [mother, first, second] = await Patient.bulkCreate([wanjiru, daniel, daniel])
  for (const { id } of [second, first]) {
    await api
      .post(`/api/patients/${mother.id}/family`)
      .send({ relativeId: id, relationship: 'child' })
  }

  const alone = (await api.get(`/api/patients/${mother.id}`)).body
  const found = (await api.get('/api/patients').query({ search: 'wanjiru' })).body
  for (const { family } of [alone, found.find(({ id }: Patient) => id === mother.id)]) {
    expect(family.map(({ id }: Patient) => id)).toEqual([first.id, second.id])
  }
})

test('DELETE /api/patients/:id/family/:relativeId removes the link on both sides', async () => {
  const [mother, son] = await Patient.bulkCreate([wanjiru, daniel])
  const unlink = () => api.delete(`/api/patients/${son.id}/family/${mother.id}`)
  await api
    .post(`/api/patients/${mother.id}/family`)
    .send({ relativeId: son.id, relationship: 'child' })

  const response = await unlink()
  expect(response.status).toBe(200)
  expect(response.body.family).toEqual([])
  expect((await api.get(`/api/patients/${mother.id}`)).body.family).toEqual([])
  expect((await unlink()).status).toBe(404)
})

test('the activity log names the changed fields, without their values', async () => {
  await Activity.destroy({ where: {} })
  const { id } = (await api.post('/api/patients').send(wanjiru)).body
  await api.patch(`/api/patients/${id}`).send({ notes: 'Very private' })

  const activities = await Activity.findAll({ order: ['id'] })
  expect(activities.map(({ action, details }) => [action, details])).toEqual([
    ['patient.registered', { patientId: id }],
    ['patient.updated', { patientId: id, fields: ['notes'] }],
  ])
})
