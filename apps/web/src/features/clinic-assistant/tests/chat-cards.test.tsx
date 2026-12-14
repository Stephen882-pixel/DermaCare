import { clinicCatalog, type AgentToRendererMessage } from '@dermacare/catalog'
import type {
  AppointmentDto,
  BillDto,
  ChatMessageDto,
  ChatStreamDto,
  PlanDto,
} from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const card = (component: object) =>
  ({
    version: '1.0',
    createSurface: {
      surfaceId: 'main',
      catalogId: clinicCatalog.id,
      components: [{ id: 'root', ...component }],
    },
  }) as AgentToRendererMessage
const planCard = (planId: number) => card({ component: 'ChangePlan', planId })

const otieno = { id: 2, name: 'Dr. Samuel Otieno' }
const createPlan = (id: number, reason: 'sick' | 'leave'): PlanDto => ({
  id,
  kind: 'absence',
  status: 'open',
  createdAt: '2026-12-14T07:00:00.000Z',
  approvedAt: null,
  absence: { practitionerId: 2, from: '2026-12-15', to: '2026-12-15', reason },
  changes: [],
})

const bill: BillDto = {
  id: 9,
  appointmentId: 5,
  createdAt: '2026-12-11T08:00:00.000Z',
  patient: { id: 2, name: 'Daniel Maina', phone: '+254700000002' },
  visit: {
    startsAt: '2026-12-11T05:30:00.000Z',
    practitioner: otieno,
    service: { id: 4, name: 'Mole removal' },
  },
  payer: 'sha',
  items: [
    { id: 1, service: { id: 4, name: 'Mole removal' }, price: 12000, insurancePays: 7200 },
    { id: 2, service: { id: 6, name: 'Wound check' }, price: 1500, insurancePays: 900 },
  ],
  payments: [],
  total: 13500,
  insurancePays: 8100,
  patientPays: 5400,
  paid: 0,
  left: 5400,
}

const booking = (id: number, status: AppointmentDto['status']): AppointmentDto => ({
  id,
  courseId: null,
  startsAt: `2099-01-0${id}T07:00:00.000Z`,
  endsAt: `2099-01-0${id}T07:30:00.000Z`,
  status,
  onlyWithPractitioner: false,
  checkedInAt: null,
  calledInAt: null,
  patient: bill.patient,
  practitioner: otieno,
  service: { id: 7, name: `Session ${id}` },
})

let plans: Record<string, PlanDto>
let saved: ChatMessageDto[]
let streamed: ChatStreamDto[]
let approved: string[]
let isPaid: boolean

const message = (id: number, a2ui: AgentToRendererMessage[] = []): ChatMessageDto => ({
  id,
  role: 'assistant',
  text: `Answer ${id}`,
  a2ui,
  isOpen: false,
  createdAt: '2026-12-14T07:00:00.000Z',
})
const chat = () => within(screen.getByRole('log'))

beforeEach(() => {
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  plans = { 42: createPlan(42, 'sick'), 43: createPlan(43, 'leave') }
  saved = []
  approved = []
  isPaid = false
  vi.stubGlobal('fetch', async (path: string, { method }: RequestInit) => {
    const [, , area, id, action] = path.split('/')
    if (path === '/api/practitioners') {
      const details = { role: 'Dermatologist', services: [], workingHours: [], absences: [] }
      return Response.json([{ ...otieno, ...details }])
    }
    if (path === '/api/conversations') return Response.json([{ id: 1 }])
    if (area === 'conversations') return Response.json(saved)
    if (area === 'chat') {
      return new Response(streamed.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(''))
    }
    if (path === '/api/bills/9') return Response.json(bill)
    if (area === 'payment-requests') {
      if (action === 'send') isPaid = true
      const { patient, left } = bill
      const request = { id: 3, billId: 9, patient, amount: 2000, left }
      const paid = { status: 'paid', reference: 'SIM1', left: left - 2000 }
      return Response.json({ ...request, ...(isPaid ? paid : { status: 'open', reference: null }) })
    }
    if (path === '/api/bills?unpaid=true&patientId=2') return Response.json([bill])
    if (path === '/api/patients/2') {
      const details = {
        dateOfBirth: '1981-05-01',
        payer: 'sha',
        notes: 'Is often late',
        family: [],
      }
      return Response.json({ ...bill.patient, ...details })
    }
    if (path === '/api/appointments?patientId=2') {
      const upcoming = [2, 3, 4, 5, 6].map((id) => booking(id, 'booked'))
      return Response.json([booking(1, 'done'), ...upcoming])
    }
    if (area === 'plans') {
      if (method === 'POST') {
        approved.push(`${id} ${action}`)
        plans[id] = { ...plans[id], status: 'done', approvedAt: new Date().toISOString() }
      }
      return Response.json(plans[id])
    }
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.restoreAllMocks()
})

test('draws a card from the answer, and its button carries out the plan', async () => {
  saved = [message(1)]
  streamed = [
    { type: 'text', text: 'Here is the plan.' },
    { type: 'a2ui', messages: [planCard(42)] },
    { type: 'done' },
  ]
  openApp('/')
  await chat().findByText('Answer 1')
  saved = [message(1), message(2, [planCard(42)])]
  await userEvent.type(screen.getByPlaceholderText('Ask or tell DermaCare'), 'He is sick{Enter}')

  expect(await chat().findByText('Dr. Samuel Otieno is sick on Tuesday 15 December.')).toBeDefined()
  await userEvent.click(await chat().findByRole('button', { name: 'Mark as away' }))

  expect(await chat().findByText(/^Carried out/)).toBeDefined()
  expect(approved).toEqual(['42 approve'])
})

test('shows the cards of an earlier conversation, as the plans are now', async () => {
  plans[43].status = 'cancelled'
  saved = [message(1, [planCard(42)]), message(2, [planCard(43)])]
  openApp('/')

  expect(await chat().findByText(/is sick on Tuesday 15 December/)).toBeDefined()
  expect(await chat().findByText(/is on leave on Tuesday 15 December/)).toBeDefined()
  expect(chat().getByText('This plan was cancelled. Nobody was moved.')).toBeDefined()
})

test('shows a bill with its items and what is left, and leads to the payment', async () => {
  saved = [message(1, [card({ component: 'BillCard', billId: 9 })])]
  openApp('/')

  expect(await chat().findByRole('heading', { name: 'Bill for Daniel Maina' })).toBeDefined()
  expect(chat().getByText('Wound check').nextSibling?.textContent).toBe('KES 1,500')
  expect(chat().getByText('Left to pay').nextSibling?.textContent).toBe('KES 5,400')
  expect(chat().getByRole('link', { name: 'Take a payment' }).getAttribute('href')).toBe(
    '/billing/9',
  )
})

test('sends a payment request once, and then shows that it is paid', async () => {
  saved = [message(1, [card({ component: 'PaymentRequest', paymentRequestId: 3 })])]
  openApp('/')

  expect(await chat().findByRole('heading', { name: 'KES 2,000 from Daniel Maina' })).toBeDefined()
  expect(chat().getByText(/\+254 700 000 002. KES 3,400 is left to pay after this/)).toBeDefined()
  await userEvent.click(chat().getByRole('button', { name: 'Send payment request' }))

  expect(await chat().findByText('Paid by M-Pesa, SIM1.')).toBeDefined()
  expect(chat().queryByRole('button', { name: 'Send payment request' })).toBeNull()
})

test('shows a patient with the first bookings, but not the notes', async () => {
  saved = [message(1, [card({ component: 'PatientCard', patientId: 2 })])]
  openApp('/')

  expect(await chat().findByRole('heading', { name: 'Daniel Maina' })).toBeDefined()
  expect(chat().getByText('KES 5,400 left')).toBeDefined()
  const upcoming = within(chat().getByRole('region', { name: 'Upcoming bookings' }))
  expect(upcoming.getAllByText(/^Session/).map((item) => item.textContent)).toEqual([
    'Session 2',
    'Session 3',
    'Session 4',
  ])
  expect(upcoming.getByText('And 2 more')).toBeDefined()
  expect(
    within(chat().getByRole('region', { name: 'Latest visits' })).getByText('Session 1'),
  ).toBeDefined()
  expect(chat().queryByText('Is often late')).toBeNull()
})

test('leaves out a card that is not in our catalog, and keeps the chat', async () => {
  const report = vi.spyOn(console, 'error').mockImplementation(() => {})
  saved = [
    message(1, [card({ component: 'Image', url: 'https://x.example/a.png' })]),
    message(2, [planCard(42)]),
  ]
  openApp('/')

  expect(await chat().findByText(/is sick on Tuesday 15 December/)).toBeDefined()
  expect(chat().getByText('Answer 1')).toBeDefined()
  expect(document.querySelector('img')).toBeNull()
  expect(report).toHaveBeenCalledWith(expect.stringContaining("Unknown component type 'Image'"))
})
