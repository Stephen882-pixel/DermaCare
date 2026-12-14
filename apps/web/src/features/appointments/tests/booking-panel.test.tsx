import type { AppointmentDto, AppointmentStatus, PractitionerDto, SlotDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const kamau: PractitionerDto = {
  id: 1,
  name: 'Dr. Njeri Kamau',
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
  workingHours: [{ isoWeekday: 1, startsAt: '08:00', endsAt: '17:00' }],
  absences: [],
}
const text = 'DermaCare: the booking of Faith Mutua is cancelled.'

let booking: AppointmentDto
let sent: { path: string; body: string }[]
let slots: SlotDto[]
let searches: URLSearchParams[]

const slot = (startsAt: string): SlotDto => ({
  startsAt,
  endsAt: startsAt,
  practitioner: { id: kamau.id, name: kamau.name },
})

const afterAction: Record<string, AppointmentStatus> = {
  'check-in': 'waiting',
  'call-in': 'with_doctor',
  finish: 'to_pay',
  missed: 'missed',
  cancel: 'cancelled',
}

async function openPanel(changes: Partial<AppointmentDto> = {}) {
  booking = { ...booking, ...changes }
  openApp('/?date=2026-12-14')
  await userEvent.click(await screen.findByRole('button', { name: /Faith Mutua/ }))
  return within(await screen.findByRole('dialog', { name: 'Faith Mutua' }))
}
const buttons = (panel: Awaited<ReturnType<typeof openPanel>>) =>
  panel.getAllByRole('button').map((button) => button.textContent)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-14T09:30:00+03:00') })
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  sent = []
  searches = []
  slots = [slot('2026-12-14T07:00:00.000Z'), slot('2026-12-16T11:30:00.000Z')]
  booking = {
    id: 7,
    courseId: null,
    startsAt: '2026-12-14T07:00:00.000Z',
    endsAt: '2026-12-14T07:15:00.000Z',
    status: 'booked',
    onlyWithPractitioner: false,
    checkedInAt: null,
    calledInAt: null,
    patient: { id: 3, name: 'Faith Mutua', phone: '+254700000008' },
    practitioner: { id: 1, name: 'Dr. Njeri Kamau' },
    service: { id: 2, name: 'Review' },
  }
  vi.stubGlobal('fetch', async (path: string, { method, body }: RequestInit) => {
    if (path === '/api/conversations') return Response.json([])
    const action = path.split('/').at(-1)!
    if (path === '/api/practitioners') return Response.json([kamau])
    if (action === 'message') {
      if (method === 'POST') sent.push({ path, body: String(body) })
      return Response.json({ kind: 'cancelled', phone: '+254700000008', text })
    }
    if (path.startsWith('/api/slots')) {
      searches.push(new URLSearchParams(path.split('?')[1]))
      return Response.json(slots)
    }
    if (method === 'PATCH') {
      sent.push({ path, body: String(body) })
      const moved = { ...booking, ...JSON.parse(String(body)) }
      booking = { ...booking, id: 99 }
      return Response.json(moved)
    }
    if (method === 'POST') {
      sent.push({ path, body: '' })
      booking = { ...booking, status: afterAction[action] }
    }
    return Response.json([booking])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.useRealTimers()
})

test('shows the booking and follows the visit step by step', async () => {
  const panel = await openPanel()
  expect(panel.getByText('14 Dec at 10:00 to 10:15')).toBeDefined()
  expect(panel.getByText('+254 700 000 008')).toBeDefined()

  for (const step of ['Check in', 'Call in', 'Finish visit']) {
    await userEvent.click(await panel.findByRole('button', { name: step }))
  }
  expect(await panel.findByText('To pay')).toBeDefined()
  expect(buttons(panel)).toEqual(['Close'])
  expect(sent.map(({ path }) => path.split('/').at(-1))).toEqual(['check-in', 'call-in', 'finish'])
})

test('offers "Did not arrive" only once the time has come', async () => {
  const panel = await openPanel()
  expect(buttons(panel)).toEqual(['Close', 'Check in', 'Move', 'Write a message', 'Cancel booking'])

  cleanup()
  vi.setSystemTime(new Date('2026-12-14T10:05:00+03:00'))
  expect(buttons(await openPanel())).toContain('Did not arrive')
})

test('offers no check in on another day', async () => {
  vi.setSystemTime(new Date('2026-12-13T09:30:00+03:00'))

  expect(buttons(await openPanel())).toEqual(['Close', 'Move', 'Write a message', 'Cancel booking'])
})

test('cancels after a second question, and sends the message only when asked', async () => {
  const panel = await openPanel()
  await userEvent.click(panel.getByRole('button', { name: 'Cancel booking' }))
  expect(sent).toEqual([])

  await userEvent.click(panel.getByRole('button', { name: 'Yes, cancel it' }))
  const message = await panel.findByLabelText<HTMLTextAreaElement>('Message to +254 700 000 008')
  expect(message.value).toBe(text)
  expect(sent).toEqual([{ path: '/api/appointments/7/cancel', body: '' }])

  await userEvent.type(message, ' Call us.')
  await userEvent.click(panel.getByRole('button', { name: 'Send message' }))
  expect((await panel.findByRole('status')).textContent).toBe('Sent to +254 700 000 008.')
  expect(sent[1].body).toBe(JSON.stringify({ text: `${text} Call us.` }))
})

test('moves to a free time and then shows the message', async () => {
  const panel = await openPanel()
  await userEvent.click(panel.getByRole('button', { name: 'Move' }))
  await userEvent.click(await panel.findByRole('button', { name: '10:00' }))
  const current = panel.getByRole<HTMLButtonElement>('button', { name: 'This is the current time' })
  expect(current.disabled).toBe(true)

  await userEvent.click(panel.getByRole('button', { name: 'Wed 16 Dec' }))
  await userEvent.click(panel.getByRole('button', { name: '14:30' }))
  await userEvent.click(panel.getByRole('button', { name: 'Move to 16 Dec at 14:30' }))

  expect(await panel.findByLabelText('Message to +254 700 000 008')).toBeDefined()
  expect(panel.getByText(/^16 Dec at 14:30/)).toBeDefined()
  expect(sent).toEqual([
    {
      path: '/api/appointments/7',
      body: JSON.stringify({ startsAt: '2026-12-16T11:30:00.000Z', practitionerId: 1 }),
    },
  ])
})

test('searches a week of free times, and narrows it down', async () => {
  const panel = await openPanel()
  await userEvent.click(panel.getByRole('button', { name: 'Move' }))
  await panel.findByRole('button', { name: '10:00' })
  expect(Object.fromEntries(searches[0])).toEqual({
    serviceId: '2',
    patientId: '3',
    practitionerId: '1',
    ignoredAppointmentId: '7',
    from: '2026-12-14',
    to: '2026-12-20',
  })

  slots = []
  await userEvent.selectOptions(panel.getByLabelText('With'), 'Anyone who does this')
  await userEvent.selectOptions(panel.getByLabelText('Time of day'), 'Afternoon')
  await userEvent.click(panel.getByRole('button', { name: 'Later' }))
  expect(await panel.findByText('No free times in these 7 days.')).toBeDefined()
  expect(Object.fromEntries(searches.at(-1)!)).toMatchObject({ from: '2026-12-21', after: '12:00' })
  expect(searches.at(-1)!.has('practitionerId')).toBe(false)
})

test('keeps a patient with the only practitioner they want', async () => {
  const panel = await openPanel({ onlyWithPractitioner: true })
  await userEvent.click(panel.getByRole('button', { name: 'Move' }))

  expect(panel.getByLabelText<HTMLSelectElement>('With').disabled).toBe(true)
})

test('closes', async () => {
  const panel = await openPanel()
  await userEvent.click(panel.getByRole('button', { name: 'Close' }))

  expect(screen.queryByRole('dialog')).toBeNull()
})
