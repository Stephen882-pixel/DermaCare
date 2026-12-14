import type { PlanChangeDto, PlanDto, PractitionerDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const kamau = { id: 1, name: 'Dr. Njeri Kamau' }
const otieno = { id: 2, name: 'Dr. Samuel Otieno' }
const at = (date: string, time: string) => new Date(`${date}T${time}:00+03:00`).toISOString()

const practitioner = (person: typeof kamau): PractitionerDto => ({
  ...person,
  role: 'Dermatologist',
  services: [
    {
      id: 2,
      name: 'Review',
      durationMinutes: 15,
      price: 2000,
      minGapDays: null,
      isInsured: true,
    },
  ],
  workingHours: [],
  absences: [],
})

const change = (id: number, name: string, changes: Partial<PlanChangeDto>): PlanChangeDto => ({
  id,
  appointmentId: id,
  patient: { id, name, phone: '+254700000001' },
  service: { id: 2, name: 'Review' },
  onlyWithPractitioner: false,
  from: { practitioner: otieno, startsAt: at('2026-12-15', '09:30') },
  to: { practitioner: kamau, startsAt: at('2026-12-15', '09:45') },
  reason: 'Nobody else is free at the same time',
  message: `The booking of ${name} has changed.`,
  undoMessage: null,
  ...changes,
})

let plan: PlanDto
let sent: string[]
let refusal: string | null
let searched: string[]

const rows = () =>
  within(screen.getByRole('region', { name: 'Patients in this plan' }))
    .getAllByRole('listitem')
    .map((row) => row.querySelector('.change-times p')!.textContent)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-14T08:00:00+03:00') })
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  sent = []
  refusal = null
  searched = []
  plan = {
    id: 42,
    kind: 'absence',
    status: 'open',
    createdAt: at('2026-12-14', '08:00'),
    approvedAt: null,
    absence: { practitionerId: 2, from: '2026-12-15', to: '2026-12-15', reason: 'sick' },
    changes: [
      change(1, 'Daniel Maina', {}),
      change(2, 'Achieng Odhiambo', {
        to: { practitioner: otieno, startsAt: at('2026-12-16', '10:00') },
        reason: 'Only wants to see Dr. Samuel Otieno',
      }),
      change(3, 'Brian Odhiambo', { to: null, message: null, reason: 'No free time found' }),
    ],
  }
  vi.stubGlobal('fetch', async (path: string, { method, body }: RequestInit) => {
    if (method !== 'GET') sent.push(`${path} ${body ?? ''}`.trim())
    if (path.includes('/slots')) {
      searched.push(path)
      return Response.json([
        { startsAt: at('2026-12-15', '14:00'), endsAt: '', practitioner: kamau },
      ])
    }
    if (method === 'PATCH') {
      plan.changes[2].to = { practitioner: kamau, startsAt: at('2026-12-15', '14:00') }
    }
    if (path === '/api/plans/42/approve') {
      if (refusal) {
        plan.status = 'outdated'
        return Response.json({ error: refusal }, { status: 409 })
      }
      plan = { ...plan, status: 'done', approvedAt: new Date().toISOString() }
    }
    if (path === '/api/plans/42/cancel') plan.status = 'cancelled'
    if (path === '/api/plans/42/undo') plan.status = 'undone'
    if (path === '/api/practitioners') {
      return Response.json([practitioner(kamau), practitioner(otieno)])
    }
    if (path.startsWith('/api/plans/42') || method === 'POST') return Response.json(plan)
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.useRealTimers()
})

test('makes a plan for someone who is sick, starting from the day in the calendar', async () => {
  openApp('/?date=2026-12-15')
  await userEvent.click(await screen.findByRole('button', { name: 'Someone is away' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Someone is away' }))
  await dialog.findByRole('option', { name: 'Dr. Samuel Otieno' })
  await userEvent.selectOptions(dialog.getByLabelText('Who'), 'Dr. Samuel Otieno')
  await userEvent.click(dialog.getByRole('button', { name: 'Make a plan' }))

  expect(await screen.findByRole('heading', { name: 'Plan for 3 patients' })).toBeDefined()
  expect(screen.getByText('Dr. Samuel Otieno is sick on Tuesday 15 December.')).toBeDefined()
  expect(screen.getByText(/^Nothing has changed yet/)).toBeDefined()
  expect(sent).toEqual([
    '/api/practitioners/2/absences {"from":"2026-12-15","to":"2026-12-15","reason":"sick"}',
  ])
})

test('shows the old and the new time, the reason and the message', async () => {
  openApp('/plans/42')
  await screen.findByRole('heading', { name: 'Plan for 3 patients' })

  expect(rows()).toEqual([
    'From 09:30 to 09:45, Dr. Njeri Kamau',
    'From 09:30 to Wed 16 Dec, 10:00, Dr. Samuel Otieno',
    'From 09:30 No new time yet',
  ])
  expect(screen.getByText('Only wants to see Dr. Samuel Otieno')).toBeDefined()
  expect(screen.getByText('The booking of Daniel Maina has changed.')).toBeDefined()
  expect(screen.getAllByText('Message to the patient')).toHaveLength(2)
})

test('writes the day with each time when someone is away for longer', async () => {
  plan.absence = { ...plan.absence!, to: '2026-12-18', reason: 'leave' }
  openApp('/plans/42')

  expect(
    await screen.findByText('Dr. Samuel Otieno is on leave from 15 Dec to 18 Dec.'),
  ).toBeDefined()
  expect(rows()[0]).toBe('From Tue 15 Dec, 09:30 to Tue 15 Dec, 09:45, Dr. Njeri Kamau')
})

test('says so when nobody has to be moved', async () => {
  plan.changes = []
  openApp('/plans/42')

  expect(await screen.findByText('Nobody has a booking to move.')).toBeDefined()
  await userEvent.click(screen.getByRole('button', { name: 'Mark as away' }))
  expect(await screen.findByText('Carried out. Dr. Samuel Otieno is marked as away.')).toBeDefined()
})

test('asks for a missing time first, and offers only what is possible in the plan', async () => {
  openApp('/plans/42')
  const approve = await screen.findByRole<HTMLButtonElement>('button', {
    name: 'Move 3 and send messages',
  })
  expect(approve.disabled).toBe(true)
  expect(screen.getByText('Choose a time for Brian Odhiambo first.')).toBeDefined()

  await userEvent.click(screen.getByRole('button', { name: 'Change Brian Odhiambo' }))
  const dialog = within(screen.getByRole('dialog', { name: 'New time for Brian Odhiambo' }))
  await userEvent.click(await dialog.findByRole('button', { name: '14:00' }))
  await userEvent.click(dialog.getByRole('button', { name: 'Plan 15 Dec at 14:00' }))

  await vi.waitFor(() => expect(approve.disabled).toBe(false))
  expect(searched[0]).toMatch(/^\/api\/plans\/42\/changes\/3\/slots\?/)
  expect(sent).toEqual([
    `/api/plans/42/changes/3 {"startsAt":"${at('2026-12-15', '14:00')}","practitionerId":1}`,
  ])
})

test('moves everyone with one press, and can undo it after a second question', async () => {
  plan.changes.pop()
  plan.changes[0].undoMessage = 'Please ignore our last message.'
  openApp('/plans/42')
  await userEvent.click(await screen.findByRole('button', { name: 'Move 2 and send messages' }))

  expect(await screen.findByText(/^Carried out/)).toBeDefined()
  expect(screen.queryByRole('button', { name: /^Change/ })).toBeNull()
  expect(screen.getByText('Possible until 08:10.')).toBeDefined()
  expect(screen.getByText(/if this is undone: Please ignore our last message/)).toBeDefined()

  await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
  expect(sent).toEqual(['/api/plans/42/approve'])
  await userEvent.click(screen.getByRole('button', { name: 'Yes, undo it' }))

  expect(await screen.findByText(/^This plan was undone/)).toBeDefined()
  expect(sent).toEqual(['/api/plans/42/approve', '/api/plans/42/undo'])
})

test('offers no undo after 10 minutes', async () => {
  plan = { ...plan, status: 'done', approvedAt: at('2026-12-14', '07:50') }
  openApp('/plans/42')

  expect(await screen.findByText(/^Carried out/)).toBeDefined()
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
})

test('says what changed when the plan is refused, and makes a new one', async () => {
  plan.changes.pop()
  refusal = 'The booking of Daniel Maina has changed'
  openApp('/plans/42')
  await userEvent.click(await screen.findByRole('button', { name: 'Move 2 and send messages' }))

  expect((await screen.findByRole('alert')).textContent).toBe(refusal)
  await userEvent.click(await screen.findByRole('button', { name: 'Make a new plan' }))
  expect(sent.at(-1)).toBe(
    '/api/practitioners/2/absences {"from":"2026-12-15","to":"2026-12-15","reason":"sick"}',
  )
})

test('cancels a plan', async () => {
  openApp('/plans/42')
  await userEvent.click(await screen.findByRole('button', { name: 'Cancel plan' }))

  expect(await screen.findByText(/^This plan was cancelled/)).toBeDefined()
  expect(screen.queryByRole('button', { name: /^Move/ })).toBeNull()
})

test('shows a plan without an absence, and offers no new one when it is outdated', async () => {
  plan = { ...plan, kind: 'move', absence: null, changes: plan.changes.slice(0, 1) }
  refusal = 'The booking of Daniel Maina has changed'
  openApp('/plans/42')

  expect(await screen.findByText('New times that were asked for at the front desk.')).toBeDefined()
  expect(rows()).toEqual(['From Tue 15 Dec, 09:30 to Tue 15 Dec, 09:45, Dr. Njeri Kamau'])
  await userEvent.click(screen.getByRole('button', { name: 'Move 1 and send the message' }))

  expect(await screen.findByText(/it can no longer be used/)).toBeDefined()
  expect(screen.queryByRole('button', { name: 'Make a new plan' })).toBeNull()
})
