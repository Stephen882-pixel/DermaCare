import type { AppointmentDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../src/shared/session.ts'
import { openApp } from './open-app.tsx'

const now = new Date('2026-12-14T10:30:00+03:00')
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60 * 1000).toISOString()

const visit = (id: number, name: string, waited: number | null): AppointmentDto => ({
  id,
  courseId: null,
  startsAt: now.toISOString(),
  endsAt: minutesAgo(-15),
  status: waited === null ? 'missed' : 'waiting',
  onlyWithPractitioner: false,
  checkedInAt: waited === null ? null : minutesAgo(waited),
  calledInAt: null,
  patient: { id, name, phone: '+254700000001' },
  practitioner: { id: 2, name: 'Dr. Samuel Otieno' },
  service: { id: 2, name: 'Review' },
})

let appointments: AppointmentDto[]
let callIn: () => Response

const rows = async () =>
  within(await screen.findByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent)
const numbers = () => screen.getAllByRole('definition').map((item) => item.textContent)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now })
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  appointments = [
    visit(1, 'Akinyi Abdi', 18),
    visit(2, 'Kevin Wafula', 26),
    visit(3, 'Mercy Rotich', null),
  ]
  vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
    if (url === '/api/conversations') return Response.json([])
    if (options.method === 'POST') return callIn()
    return Response.json(url === '/api/practitioners' ? [] : appointments)
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.useRealTimers()
})

test('shows who is waiting, longest first, and the numbers of the day', async () => {
  openApp('/')

  expect(await rows()).toEqual([
    'Kevin WafulaArrived 10:04Dr. Samuel Otieno26 minCall in',
    'Akinyi AbdiArrived 10:12Dr. Samuel Otieno18 minCall in',
  ])
  expect(numbers()).toEqual(['3', '2', '26 min', '1'])
})

test('takes a patient off the list when they are called in', async () => {
  callIn = () => {
    appointments = appointments.map((item) =>
      item.id === 2 ? { ...item, status: 'with_doctor' } : item,
    )
    return Response.json(appointments[1])
  }
  openApp('/')
  await userEvent.click(await screen.findByRole('button', { name: 'Call in Kevin Wafula' }))

  await vi.waitFor(() => expect(numbers()).toEqual(['3', '1', '18 min', '1']))
})

test('explains why a patient could not be called in', async () => {
  callIn = () => Response.json({ error: 'This is not possible' }, { status: 409 })
  openApp('/')
  await userEvent.click(await screen.findByRole('button', { name: 'Call in Kevin Wafula' }))

  expect((await screen.findByRole('alert')).textContent).toBe('This is not possible')
})

test('shows the waiting room only for today', async () => {
  openApp('/?date=2026-12-15')

  await screen.findByText('did not arrive')
  expect(screen.queryByText('Waiting room')).toBeNull()
  expect(numbers()).toEqual(['3', '1'])
})
