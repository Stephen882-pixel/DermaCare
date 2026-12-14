import type { ChatMessageDto, ChatStreamDto } from '@dermacare/shared'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { app } from '../../../app.ts'
import { sequelize } from '../../../database/sequelize.ts'
import { Activity } from '../../activity/models/activity.model.ts'
import { Appointment } from '../../appointments/models/appointment.model.ts'
import { tools } from '../tools/index.ts'
import { Patient } from '../../patients/index.ts'
import { Plan } from '../../plans/models/plan.model.ts'
import { at, next } from '../../../../testing/clinic-dates.ts'
import { emptyTables } from '../../../../testing/empty-tables.ts'
import { answerWith, fakeDeepSeek, seenRequests } from '../../../../testing/fake-deepseek.ts'
import { logIn } from '../../../../testing/log-in.ts'

const kamau = 1
const otieno = 2
const review = 2
const monday = next(1)
const absence = { practitionerId: otieno, from: monday, to: monday, reason: 'sick' }

const api = request.agent(app)
let conversationId: number
let booking: Appointment

async function ask(name: string, input: object): Promise<ChatStreamDto[]> {
  answerWith({ calls: [{ name, input }] }, { pieces: ['Here is the plan.'] })
  const response = await api
    .post(`/api/chat/${conversationId}/messages`)
    .send({ text: 'Dr. Otieno is sick' })
  return response.text
    .split('\n')
    .filter((line) => line.startsWith('data: '))
    .map((line) => JSON.parse(line.slice('data: '.length)))
}

const lastResult = () =>
  JSON.parse(seenRequests.at(-1)!.messages.findLast(({ role }) => role === 'tool')!.content)

beforeAll(async () => {
  await new Promise<void>((resolve) => fakeDeepSeek.listen(5998, resolve))
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(async () => {
  await emptyTables()
  seenRequests.length = 0
  conversationId = (await api.post('/api/conversations')).body.id
  const patient = await Patient.create({
    name: 'Faith Mutua',
    phone: '+254700000008',
    dateOfBirth: '1990-01-01',
    payer: 'self',
  })
  booking = await Appointment.create({
    patientId: patient.id,
    practitionerId: otieno,
    serviceId: review,
    startsAt: new Date(at(monday, '09:30')),
    endsAt: new Date(at(monday, '09:45')),
  })
})
afterAll(async () => {
  fakeDeepSeek.close()
  await sequelize.close()
})

test('prepares a plan, changes nothing, and links to it', async () => {
  const events = await ask('plan_absence', absence)
  const [plan] = await Plan.findAll()

  expect(lastResult()).toMatchObject({
    planId: plan.id,
    status: 'waiting for approval, nothing has changed yet',
    summary: { patients: 1, keepTheirDayAndTime: 1, moveToAnotherDay: [], noNewTime: [] },
    changes: [
      {
        patient: 'Faith Mutua',
        from: `Mon ${monday} 09:30 with Dr. Samuel Otieno`,
        to: `Mon ${monday} 09:30 with Dr. Njeri Kamau`,
      },
    ],
  })
  expect(events.filter(({ type }) => type === 'text')).toEqual([
    { type: 'text', text: 'Here is the plan.' },
    { type: 'text', text: `\n\n/plans/${plan.id}` },
  ])
  expect((await booking.reload()).practitionerId).toBe(otieno)

  const messages: ChatMessageDto[] = (
    await api.get(`/api/conversations/${conversationId}/messages`)
  ).body
  expect(messages.at(-1)!.text).toBe(`Here is the plan.\n\n/plans/${plan.id}`)
})

test('the log shows who prepared the plan and who approved it', async () => {
  await ask('plan_absence', absence)
  const [plan] = await Plan.findAll()
  await api.post(`/api/plans/${plan.id}/approve`)

  const activities = await Activity.findAll({ order: ['id'] })
  expect(activities.map(({ action, byAssistant }) => [action, byAssistant])).toEqual([
    ['plan.created', true],
    ['appointment.updated', false],
    ['plan.approved', false],
    ['message.sent', false],
  ])
  expect((await booking.reload()).practitionerId).toBe(kamau)

  await ask('get_plan', { planId: plan.id })
  expect(lastResult().status).toContain('carried out')
})

test('explains a day that is not possible', async () => {
  await ask('plan_absence', { ...absence, from: '2020-01-06', to: '2020-01-06' })

  expect(lastResult().error).toContain('Choose today or a later date')
  expect(await Plan.count()).toBe(0)
})

test('the assistant has no way to carry out a plan', async () => {
  const names = tools.map(({ name }) => name)
  expect(names.filter((name) => /approve|carry|apply|undo|send|move/.test(name))).toEqual([
    'plan_move',
  ])

  await ask('plan_absence', absence)
  const [plan] = await Plan.findAll()
  for (const name of ['approve_plan', 'carry_out_plan', 'undo_plan']) {
    await ask(name, { planId: plan.id })
    expect(lastResult()).toEqual({ error: `There is no tool called ${name}` })
  }
  expect((await plan.reload()).status).toBe('open')
})
