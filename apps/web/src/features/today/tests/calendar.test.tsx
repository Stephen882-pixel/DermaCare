import type { AppointmentDto, AppointmentStatus, PractitionerDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const monday = '2026-12-14'
const hours = { isoWeekday: 1, startsAt: '08:00', endsAt: '17:00' }

const practitioner = (id: number, name: string): PractitionerDto => ({
  id,
  name,
  role: 'Dermatologist',
  services: [],
  workingHours: [hours],
  absences: [],
})

const booking = (
  id: number,
  patientName: string,
  time: string,
  status: AppointmentStatus,
): AppointmentDto => ({
  id,
  courseId: null,
  startsAt: `${monday}T${time}:00+03:00`,
  endsAt: new Date(Date.parse(`${monday}T${time}:00+03:00`) + 30 * 60 * 1000).toISOString(),
  status,
  onlyWithPractitioner: false,
  checkedInAt: null,
  calledInAt: null,
  patient: { id, name: patientName, phone: '+254700000001' },
  practitioner: { id: 1, name: 'Dr. Njeri Kamau' },
  service: { id: 2, name: 'Review' },
})

let practitioners: PractitionerDto[]
let appointments: AppointmentDto[]
const requested: string[] = []

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-10T10:00:00+03:00') })
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  practitioners = [practitioner(1, 'Dr. Njeri Kamau'), practitioner(2, 'Dr. Samuel Otieno')]
  appointments = []
  requested.length = 0
  vi.stubGlobal('fetch', async (url: string) => {
    requested.push(url)
    return Response.json(url === '/api/practitioners' ? practitioners : appointments)
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.useRealTimers()
})

test('shows each booking at its time, under its practitioner', async () => {
  appointments = [
    booking(1, 'Peter Omondi', '09:00', 'waiting'),
    booking(2, 'Faith Mutua', '10:00', 'cancelled'),
  ]
  openApp(`/?date=${monday}`)

  const kamau = within(await screen.findByRole('region', { name: 'Dr. Njeri Kamau' }))
  const item = kamau.getByRole('listitem')
  expect(item.textContent).toBe('09:00 to 09:30Peter Omondi Review · Waiting')
  expect(item.style.top).toBe('92px')
  expect(item.style.height).toBe('46px')

  const otieno = within(screen.getByRole('region', { name: 'Dr. Samuel Otieno' }))
  expect(otieno.queryAllByRole('listitem')).toEqual([])
  expect(screen.getByRole('heading', { name: 'Monday 14 December' })).toBeDefined()
  expect(screen.getByText('The clinic closes at 17:00.')).toBeDefined()
})

test('says when a practitioner is away', async () => {
  practitioners[1].absences = [{ from: monday, to: monday, reason: 'sick' }]
  openApp(`/?date=${monday}`)

  expect(await screen.findByText('Away, sick')).toBeDefined()
})

test('moves to another day', async () => {
  openApp(`/?date=${monday}`)
  await screen.findByRole('region', { name: 'Calendar' })
  await userEvent.click(screen.getByRole('button', { name: 'Previous day' }))

  expect(screen.getByRole('heading', { name: 'Sunday 13 December' })).toBeDefined()
  expect(await screen.findByText('The clinic is closed on this day.')).toBeDefined()
  expect(requested).toContain('/api/appointments?from=2026-12-13&to=2026-12-13')
})

test('opens today when the address has no real date', async () => {
  openApp('/?date=soon')

  expect(await screen.findByText(/^It is \d\d:\d\d/)).toBeDefined()
})
