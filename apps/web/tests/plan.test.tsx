import type { PlanChangeDto, PlanDto, PractitionerDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../src/shared/session.ts'
import { openApp } from './open-app.tsx'

const kamau = { id: 1, name: 'Dr. Njeri Kamau' }
const otieno = { id: 2, name: 'Dr. Samuel Otieno' }
const at = (date: string, time: string) => new Date(`${date}T${time}:00+03:00`).toISOString()

const practitioner = (person: typeof kamau): PractitionerDto => ({
  ...person,
  role: 'Dermatologist',
  services: [],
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

const rows = () =>
  within(screen.getByRole('region', { name: 'Patients in this plan' }))
    .getAllByRole('listitem')
    .map((row) => row.querySelector('.change-times p')!.textContent)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-14T08:00:00+03:00') })
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  sent = []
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
    if (method === 'POST') sent.push(`${path} ${body}`)
    if (path === '/api/practitioners') {
      return Response.json([practitioner(kamau), practitioner(otieno)])
    }
    if (path === '/api/plans/42' || method === 'POST') return Response.json(plan)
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
  plan.absence = { ...plan.absence, to: '2026-12-18', reason: 'leave' }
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
})
