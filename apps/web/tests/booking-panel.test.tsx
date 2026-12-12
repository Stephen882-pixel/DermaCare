import type { AppointmentDto, AppointmentStatus, PractitionerDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../src/shared/session.ts'
import { openApp } from './open-app.tsx'

const kamau: PractitionerDto = {
  id: 1,
  name: 'Dr. Njeri Kamau',
  role: 'Dermatologist',
  services: [],
  workingHours: [{ isoWeekday: 1, startsAt: '08:00', endsAt: '17:00' }],
  absences: [],
}
const text = 'DermaCare: the booking of Faith Mutua is cancelled.'

let booking: AppointmentDto
let sent: { path: string; body: string }[]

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
    const action = path.split('/').at(-1)!
    if (path === '/api/practitioners') return Response.json([kamau])
    if (action === 'message') {
      if (method === 'POST') sent.push({ path, body: String(body) })
      return Response.json({ kind: 'cancelled', phone: '+254700000008', text })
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
  expect(panel.getByText('+254700000008')).toBeDefined()

  for (const step of ['Check in', 'Call in', 'Finish visit']) {
    await userEvent.click(await panel.findByRole('button', { name: step }))
  }
  expect(await panel.findByText('To pay')).toBeDefined()
  expect(buttons(panel)).toEqual(['Close'])
  expect(sent.map(({ path }) => path.split('/').at(-1))).toEqual(['check-in', 'call-in', 'finish'])
})

test('offers "Did not arrive" only once the time has come', async () => {
  const panel = await openPanel()
  expect(buttons(panel)).toEqual(['Close', 'Check in', 'Write a message', 'Cancel booking'])

  cleanup()
  vi.setSystemTime(new Date('2026-12-14T10:05:00+03:00'))
  expect(buttons(await openPanel())).toContain('Did not arrive')
})

test('offers no check in on another day', async () => {
  vi.setSystemTime(new Date('2026-12-13T09:30:00+03:00'))

  expect(buttons(await openPanel())).toEqual(['Close', 'Write a message', 'Cancel booking'])
})

test('cancels after a second question, and sends the message only when asked', async () => {
  const panel = await openPanel()
  await userEvent.click(panel.getByRole('button', { name: 'Cancel booking' }))
  expect(sent).toEqual([])

  await userEvent.click(panel.getByRole('button', { name: 'Yes, cancel it' }))
  const message = await panel.findByLabelText<HTMLTextAreaElement>('Message to +254700000008')
  expect(message.value).toBe(text)
  expect(sent).toEqual([{ path: '/api/appointments/7/cancel', body: '' }])

  await userEvent.type(message, ' Call us.')
  await userEvent.click(panel.getByRole('button', { name: 'Send message' }))
  expect((await panel.findByRole('status')).textContent).toBe('Sent to +254700000008.')
  expect(sent[1].body).toBe(JSON.stringify({ text: `${text} Call us.` }))
})

test('closes', async () => {
  const panel = await openPanel()
  await userEvent.click(panel.getByRole('button', { name: 'Close' }))

  expect(screen.queryByRole('dialog')).toBeNull()
})
