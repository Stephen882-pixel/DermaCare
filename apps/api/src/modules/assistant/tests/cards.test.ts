import { addDays, type ChatMessageDto, type ChatStreamDto } from '@dermacare/shared'
import { clinicCatalog } from '@dermacare/catalog'
import request from 'supertest'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { app } from '../../../app.ts'
import { sequelize } from '../../../database/sequelize.ts'
import { Appointment } from '../../appointments/models/appointment.model.ts'
import { CoursePlan } from '../../courses/models/course-plan.model.ts'
import { Patient } from '../../patients/index.ts'
import { Plan } from '../../plans/models/plan.model.ts'
import { at, next } from '../../../../testing/clinic-dates.ts'
import { emptyTables } from '../../../../testing/empty-tables.ts'
import { answerWith, fakeDeepSeek, seenRequests } from '../../../../testing/fake-deepseek.ts'
import { logIn } from '../../../../testing/log-in.ts'

const monday = next(1)
const api = request.agent(app)
let conversationId: number
let report: ReturnType<typeof vi.spyOn>

const cardOf = (planId: number) => ({
  version: '1.0',
  createSurface: {
    surfaceId: 'plan',
    catalogId: clinicCatalog.id,
    components: [{ id: 'root', component: 'ChangePlan', planId }],
  },
})

async function ask(): Promise<ChatStreamDto[]> {
  const response = await api
    .post(`/api/chat/${conversationId}/messages`)
    .send({ text: 'Dr. Otieno is sick' })
  return response.text
    .split('\n')
    .filter((line) => line.startsWith('data: '))
    .map((line) => JSON.parse(line.slice('data: '.length)))
}

async function getAnswer() {
  const messages: ChatMessageDto[] = (
    await api.get(`/api/conversations/${conversationId}/messages`)
  ).body
  return messages.at(-1)!
}

async function createPlan() {
  const absence = { from: monday, to: monday, reason: 'sick' }
  const { body } = await api.post('/api/practitioners/2/absences').send(absence)
  return body.id as number
}

const createWanjiru = () =>
  Patient.create({
    name: 'Wanjiru Njoroge',
    phone: '+254700000001',
    dateOfBirth: '1994-03-18',
    payer: 'self',
  })

beforeAll(async () => {
  await new Promise<void>((resolve) => fakeDeepSeek.listen(5998, resolve))
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(async () => {
  await emptyTables()
  seenRequests.length = 0
  conversationId = (await api.post('/api/conversations')).body.id
  report = vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
})
afterAll(async () => {
  fakeDeepSeek.close()
  await sequelize.close()
})

test('teaches the model our components', async () => {
  answerWith({ pieces: ['Hello'] })
  await ask()

  const [{ content }] = seenRequests[0].messages
  expect(content).toContain('ChangePlan(planId')
  expect(content).toContain('CoursePlan(coursePlanId')
  expect(content).toContain('SlotPicker(searchId')
  expect(content).toContain('A number without quotes')
  expect(content).not.toContain('• Image(')
  expect(content).not.toContain('deleteSurface')
})

test('turns a card that arrives in pieces into A2UI, and saves it', async () => {
  const planId = await createPlan()
  const pieces = [
    'Here it is.\n<a2',
    'ui>\nsurface("plan")\nroot = Chan',
    `gePlan(${planId})\n</a2ui>`,
  ]
  answerWith({ calls: [{ name: 'get_plan', input: { planId } }] }, { pieces })
  const events = await ask()

  expect(events.filter(({ type }) => type === 'a2ui')).toEqual([
    { type: 'a2ui', messages: [cardOf(planId)] },
  ])
  expect(JSON.stringify(events)).not.toContain('<a2ui>')
  expect(await getAnswer()).toMatchObject({ text: 'Here it is.', a2ui: [cardOf(planId)] })

  await ask()
  expect(seenRequests.at(-1)!.messages.at(-2)!.content).toBe(pieces.join(''))
})

test('links to a plan only when its card is not shown', async () => {
  const planId = await createPlan()
  const call = { name: 'get_plan', input: { planId } }

  answerWith({ calls: [call] }, { pieces: [`<a2ui>\nroot = ChangePlan(${planId})\n</a2ui>`] })
  await ask()
  expect(await getAnswer()).toMatchObject({ text: '', a2ui: [{ version: '1.0' }] })

  answerWith({ calls: [call] }, { pieces: ['Here is the plan.'] })
  await ask()
  expect(await getAnswer()).toMatchObject({
    text: `Here is the plan.\n\n/plans/${planId}`,
    a2ui: [],
  })
})

describe('a wrong card', () => {
  const broken = (planId: number) => `Ready.\n<a2ui>\nroot = ChangePlan("${planId}")\n</a2ui>`
  const correct = (planId: number) =>
    `<a2ui>\nsurface("plan")\nroot = ChangePlan(${planId})\n</a2ui>`
  const lookUp = (planId: number) => ({ calls: [{ name: 'get_plan', input: { planId } }] })

  test('is corrected once, while the text stays', async () => {
    const planId = await createPlan()
    answerWith(lookUp(planId), { pieces: [broken(planId)] }, { pieces: [correct(planId)] })
    const events = await ask()

    expect(events.slice(1)).toEqual([
      { type: 'text', text: 'Ready.' },
      { type: 'a2ui', messages: [cardOf(planId)] },
      { type: 'done' },
    ])
    expect(seenRequests.at(-1)!.messages.at(-1)!.content).toContain(
      'Expected number, received string',
    )
    expect(await getAnswer()).toMatchObject({ text: 'Ready.', a2ui: [cardOf(planId)] })
  })

  test('is forgotten, so the model does not copy its own mistake', async () => {
    const planId = await createPlan()
    answerWith(lookUp(planId), { pieces: [broken(planId)] }, { pieces: [correct(planId)] })
    await ask()
    answerWith({ pieces: ['Hello'] })
    await ask()

    const conversation = JSON.stringify(seenRequests.at(-1)!.messages.slice(1))
    expect(conversation).toContain(`ChangePlan(${planId})`)
    expect(conversation).not.toContain('could not show')
    expect(conversation).not.toContain(`ChangePlan(\\"${planId}`)
  })

  test('never reaches the screen, also when the mistake comes at the end', async () => {
    const planId = await createPlan()
    const cutOff = ['<a2ui>\nroot = Change', `Plan(${planId})\n`]
    answerWith(lookUp(planId), { pieces: cutOff }, { pieces: [correct(planId)] })
    const events = await ask()

    expect(events.filter(({ type }) => type === 'a2ui')).toEqual([
      { type: 'a2ui', messages: [cardOf(planId)] },
    ])
  })

  test('becomes a link when the correction does not work either', async () => {
    const planId = await createPlan()
    answerWith(lookUp(planId), { pieces: [broken(planId)] }, { status: 500 })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const events = await ask()

    expect(events.at(-1)).toEqual({ type: 'done' })
    expect(await getAnswer()).toMatchObject({ text: `Ready.\n\n/plans/${planId}`, a2ui: [] })
  })
})

test('leaves a card out that is wrong twice, and the link is still there', async () => {
  const planId = await createPlan()
  answerWith(
    { calls: [{ name: 'get_plan', input: { planId } }] },
    { pieces: [`Ready.\n<a2ui>\nroot = ChangePlan("${planId}")\n</a2ui>`] },
  )
  await ask()

  expect(await getAnswer()).toMatchObject({ text: `Ready.\n\n/plans/${planId}`, a2ui: [] })
  expect(report).toHaveBeenCalledWith(expect.stringContaining('Expected number, received string'))
  expect(await Plan.count({ where: { status: 'open' } })).toBe(1)
})

test('never shows a plan that no tool returned, even when it exists', async () => {
  const planId = await createPlan()
  answerWith({ pieces: [`Look.\n<a2ui>\nroot = ChangePlan(${planId})\n</a2ui>`] })
  await ask()

  expect(await getAnswer()).toMatchObject({ text: 'Look.', a2ui: [] })
  expect(report).toHaveBeenCalledWith(
    `A card was wrong: No tool returned planId ${planId} in this conversation.`,
  )
})

test('does not take the number of a course plan for another plan', async () => {
  const planId = await createPlan()
  const { id: patientId } = await createWanjiru()
  const course = { patientId, practitionerId: 4, serviceId: 7, sessions: 2, gapWeeks: 4 }
  const firstSessionAt = new Date(at(next(6), '10:00'))
  await CoursePlan.create({ ...course, id: planId, firstSessionAt })
  const call = { name: 'get_course_plan', input: { coursePlanId: planId } }

  answerWith({ calls: [call] }, { pieces: [`<a2ui>\nroot = ChangePlan(${planId})\n</a2ui>`] })
  await ask()
  expect(await getAnswer()).toMatchObject({ text: `/course-plans/${planId}`, a2ui: [] })

  answerWith({ calls: [call] }, { pieces: [`<a2ui>\nroot = CoursePlan(${planId})\n</a2ui>`] })
  await ask()
  const [card] = (await getAnswer()).a2ui
  expect(card).toMatchObject({
    createSurface: { components: [{ component: 'CoursePlan', coursePlanId: planId }] },
  })
})

test('shows free times only for a search that a tool made', async () => {
  const input = { serviceId: 2, from: monday, to: monday }
  const call = { name: 'find_free_slots', input }
  answerWith({ calls: [call] }, { pieces: ['Thursday at 10:00 is free.'] })
  await ask()
  expect(await getAnswer()).toMatchObject({ text: 'Thursday at 10:00 is free.', a2ui: [] })

  const { searchId } = JSON.parse(seenRequests.at(-1)!.messages.at(-1)!.content)
  const cardFor = (id: number) => `<a2ui>\nsurface("times")\nroot = SlotPicker(${id})\n</a2ui>`
  answerWith({ pieces: [cardFor(searchId)] })
  await ask()
  const [card] = (await getAnswer()).a2ui
  expect(card).toMatchObject({
    createSurface: { components: [{ component: 'SlotPicker', searchId }] },
  })

  answerWith({ pieces: [`Look.${cardFor(searchId + 1)}`] })
  await ask()
  expect(await getAnswer()).toMatchObject({ text: 'Look.', a2ui: [] })
})

test('shows the waiting room, which has no id to check', async () => {
  answerWith({ pieces: ['<a2ui>\nsurface("w")\nroot = WaitingRoom()\n</a2ui>'] })
  await ask()

  expect((await getAnswer()).a2ui).toMatchObject([
    { createSurface: { components: [{ id: 'root', component: 'WaitingRoom' }] } },
  ])
})

test('shows a week only when a tool added up its numbers', async () => {
  const period = { from: monday, to: addDays(monday, 6) }
  const card = (week: string) => `<a2ui>\nsurface("w")\nroot = WeekChart("${week}")\n</a2ui>`
  const call = { name: 'get_overview', input: period }

  answerWith({ calls: [call] }, { pieces: [card(monday)] })
  await ask()
  expect((await getAnswer()).a2ui).toMatchObject([
    { createSurface: { components: [{ component: 'WeekChart', week: monday }] } },
  ])

  answerWith({ pieces: [`Look.${card('2020-01-06')}`] })
  await ask()
  expect(await getAnswer()).toMatchObject({ text: 'Look.', a2ui: [] })
})

test('shows a patient only when a tool found them', async () => {
  const { id: patientId } = await createWanjiru()
  const card = (id: number) => `<a2ui>\nsurface("patient")\nroot = PatientCard(${id})\n</a2ui>`
  const search = { calls: [{ name: 'find_patient', input: { search: 'Wanjiru' } }] }

  answerWith(search, { pieces: [card(patientId)] })
  await ask()
  expect((await getAnswer()).a2ui).toMatchObject([
    { createSurface: { components: [{ component: 'PatientCard', patientId }] } },
  ])

  answerWith({ pieces: [`Look.${card(patientId + 1)}`] })
  await ask()
  expect(await getAnswer()).toMatchObject({ text: 'Look.', a2ui: [] })
})

test('shows a bill that was found inside the details of a patient', async () => {
  const { id: patientId } = await createWanjiru()
  const visit = await Appointment.create({
    patientId,
    practitionerId: 1,
    serviceId: 1,
    startsAt: new Date(),
    endsAt: new Date(Date.now() + 1_800_000),
    status: 'to_pay',
  })
  const { id: billId } = (await api.post('/api/bills').send({ appointmentId: visit.id })).body
  const card = (id: number) => `<a2ui>\nsurface("bill")\nroot = BillCard(${id})\n</a2ui>`

  answerWith(
    { calls: [{ name: 'get_patient', input: { patientId } }] },
    { pieces: [`KES 3,500 is left.\n${card(billId)}`] },
  )
  await ask()
  expect(await getAnswer()).toMatchObject({
    text: 'KES 3,500 is left.',
    a2ui: [{ createSurface: { components: [{ component: 'BillCard', billId }] } }],
  })

  answerWith({ pieces: [`Look.${card(billId + 1)}`] })
  await ask()
  expect(await getAnswer()).toMatchObject({ text: 'Look.', a2ui: [] })
})

test('drafts a message only for bookings that a tool found', async () => {
  const { id: patientId } = await createWanjiru()
  const startsAt = new Date(at(monday, '10:00'))
  const place = { patientId, practitionerId: 1, serviceId: 2 }
  const endsAt = new Date(at(monday, '10:15'))
  const { id } = await Appointment.create({ ...place, startsAt, endsAt })
  const card = (ids: number[]) =>
    `<a2ui>\nsurface("m")\n$/text = "DermaCare: hello."\nroot = MessageDraft([${ids}], $/text)\n</a2ui>`
  const look = { calls: [{ name: 'list_bookings', input: { from: monday, to: monday } }] }

  answerWith(look, { pieces: [card([id])] })
  await ask()
  expect((await getAnswer()).a2ui).toMatchObject([
    {
      createSurface: {
        components: [{ component: 'MessageDraft', bookingIds: [id], text: { '@path': '/text' } }],
        dataModel: { text: 'DermaCare: hello.' },
        sendDataModel: true,
      },
    },
  ])

  answerWith({ pieces: [`Look.${card([id, id + 1])}`] })
  await ask()
  expect(await getAnswer()).toMatchObject({ text: 'Look.', a2ui: [] })
})

test('fills in a form with data, and keeps data and layout apart', async () => {
  const known = '$/patient = {name: "Grace Wambui", payer: "sha"}'
  answerWith({ pieces: [`<a2ui>\n${known}\nroot = PatientForm($/patient)\n</a2ui>`] })
  await ask()

  expect((await getAnswer()).a2ui).toMatchObject([
    {
      createSurface: {
        components: [{ component: 'PatientForm', patient: { '@path': '/patient' } }],
        dataModel: { patient: { name: 'Grace Wambui', payer: 'sha' } },
        sendDataModel: true,
      },
    },
  ])
})

test('asks again for a form that points at data which is not there', async () => {
  const fill = (line: string) => `<a2ui>\nroot = PatientForm($/patient)\n${line}\n</a2ui>`
  answerWith(
    { pieces: [fill('patient = {name: "Grace Wambui"}')] },
    { pieces: [fill('$/patient = {name: "Grace Wambui"}')] },
  )
  await ask()

  expect(seenRequests.at(-1)!.messages.at(-1)!.content).toContain('There is no data in $/patient.')
  expect(JSON.stringify((await getAnswer()).a2ui)).toContain('Grace Wambui')
})

test('tells the model what is in the open form, but not the chat', async () => {
  const typed = {
    name: 'Grace Wambui',
    phone: '',
    dateOfBirth: '1990-04-02',
    payer: 'gold',
    age: 36,
  }
  answerWith({ pieces: ['Fine.'] })
  await api.post(`/api/chat/${conversationId}/messages`).send({
    text: 'She pays with SHA',
    a2uiRendererDataModel: { version: '1.0', surfaces: { form: { patient: typed } } },
  })

  expect(seenRequests[0].messages.at(-1)!.content).toBe(
    'She pays with SHA\n\nThe open PatientForm has: {"name":"Grace Wambui","dateOfBirth":"1990-04-02"}',
  )
  const { body } = await api.get(`/api/conversations/${conversationId}/messages`)
  expect(body[0].text).toBe('She pays with SHA')
})

test('can show a plan again later in the same conversation', async () => {
  const planId = await createPlan()
  answerWith({ calls: [{ name: 'get_plan', input: { planId } }] }, { pieces: ['Here it is.'] })
  await ask()
  answerWith({ pieces: [`<a2ui>\nsurface("plan")\nroot = ChangePlan(${planId})\n</a2ui>`] })
  await ask()

  expect((await getAnswer()).a2ui).toEqual([cardOf(planId)])
})

test('says so when the answer was only a wrong card', async () => {
  answerWith({ pieces: ['<a2ui>\nroot = Image("https://x.example/a.png")\n</a2ui>'] })

  const path = `/api/chat/${conversationId}/messages`
  const response = await api.post(path).send({ text: 'Show me a picture' })

  expect(response.status).toBe(503)
  expect(response.body.error).toContain('did not find an answer')
})

describe('a card stays open', () => {
  const form = {
    pieces: ['<a2ui>\nsurface("f")\n$/patient = {}\nroot = PatientForm($/patient)\n</a2ui>'],
  }

  async function listOpen() {
    const messages: ChatMessageDto[] = (
      await api.get(`/api/conversations/${conversationId}/messages`)
    ).body
    return messages.flatMap(({ isOpen }, index) => (isOpen ? index : []))
  }

  test('after another question, until there is a newer one', async () => {
    answerWith(form, { pieces: ['KES 3,500.'] })
    await ask()
    await ask()
    expect(await listOpen()).toEqual([1])

    answerWith(form)
    await ask()
    expect(await listOpen()).toEqual([5])
  })

  test('next to a card that only shows something', async () => {
    const planId = await createPlan()
    answerWith(
      form,
      { calls: [{ name: 'get_plan', input: { planId } }] },
      { pieces: [`<a2ui>\nsurface("plan")\nroot = ChangePlan(${planId})\n</a2ui>`] },
    )
    await ask()
    await ask()
    expect((await getAnswer()).a2ui).toHaveLength(1)
    expect(await listOpen()).toEqual([1])
  })

  test('until the user used it', async () => {
    answerWith(form, { pieces: ['Done.'] })
    await ask()
    const { id: patientId } = await createWanjiru()
    const action = { name: 'patient_registered', context: { patientId } }
    await api.post(`/api/chat/${conversationId}/actions`).send({ version: '1.0', action })

    expect(await listOpen()).toEqual([])
  })

  test('until the assistant booked, but not when the booking failed', async () => {
    const { id: patientId } = await createWanjiru()
    const book = (time: string) => {
      const input = { patientId, serviceId: 2, practitionerId: 1, date: monday, time }
      return { calls: [{ name: 'book_appointment', input }] }
    }
    answerWith(form, book('23:00'), { pieces: ['That is not possible.'] })
    await ask()
    await ask()
    expect(await listOpen()).toEqual([1])

    answerWith(book('10:00'), { pieces: ['Booked.'] })
    await ask()
    expect(await listOpen()).toEqual([])
  })
})
