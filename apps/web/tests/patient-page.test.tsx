import type { AppointmentDto, BillDto, PatientDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { findAge } from '../src/features/patients/age.ts'
import { setSession } from '../src/shared/session.ts'
import { openApp } from './open-app.tsx'

const achieng: PatientDto = {
  id: 3,
  name: 'Achieng Odhiambo',
  phone: '+254700000003',
  family: [{ id: 4, name: 'Brian Odhiambo', relationship: 'child' }],
  dateOfBirth: '1988-12-25',
  payer: 'private',
  notes: 'Comes by matatu',
}
const brian: PatientDto = {
  ...achieng,
  id: 4,
  name: 'Brian Odhiambo',
  family: [],
  notes: '',
}

const visit = (id: number, date: string, changes: Partial<AppointmentDto>): AppointmentDto => ({
  id,
  courseId: null,
  startsAt: `${date}T10:00:00+03:00`,
  endsAt: `${date}T10:45:00+03:00`,
  status: 'booked',
  onlyWithPractitioner: false,
  checkedInAt: null,
  calledInAt: null,
  patient: { id: 3, name: 'Achieng Odhiambo', phone: '+254700000003' },
  practitioner: { id: 4, name: 'Lilian Chebet' },
  service: { id: 7, name: 'Laser session' },
  ...changes,
})

const bill: BillDto = {
  id: 9,
  appointmentId: 1,
  createdAt: '2026-11-02T08:00:00.000Z',
  patient: { id: 3, name: 'Achieng Odhiambo', phone: '+254700000003' },
  visit: {
    startsAt: '2026-11-02T07:00:00.000Z',
    practitioner: { id: 4, name: 'Lilian Chebet' },
    service: { id: 7, name: 'Laser session' },
  },
  payer: 'private',
  items: [{ id: 1, service: { id: 7, name: 'Laser session' }, price: 8000, insurancePays: 0 }],
  payments: [],
  total: 8000,
  insurancePays: 0,
  patientPays: 8000,
  paid: 3000,
  left: 5000,
}

const rowsOf = (title: string) =>
  within(screen.getByRole('region', { name: title }))
    .queryAllByRole('row')
    .slice(1)
    .map((row) => row.textContent)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-14T10:15:00+03:00') })
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  const appointments = [
    visit(1, '2026-11-02', { courseId: 8, status: 'done' }),
    visit(2, '2026-11-20', { status: 'missed' }),
    visit(3, '2026-12-14', { courseId: 8, status: 'waiting' }),
    visit(4, '2027-01-04', { courseId: 8 }),
    visit(5, '2027-01-11', { status: 'cancelled' }),
  ]
  vi.stubGlobal('fetch', async (path: string) => {
    if (path === '/api/patients/3') return Response.json(achieng)
    if (path === '/api/patients/4') return Response.json(brian)
    if (path.startsWith('/api/patients/')) {
      return Response.json({ error: 'Patient not found' }, { status: 404 })
    }
    if (path === '/api/appointments?patientId=3') return Response.json(appointments)
    if (path === '/api/bills?unpaid=true&patientId=3') return Response.json([bill])
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.useRealTimers()
})

test('shows everything about one patient', async () => {
  openApp('/patients/3')
  await screen.findByRole('region', { name: 'Visits' })

  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Achieng Odhiambo')
  expect(screen.getByText('37')).toBeDefined()
  expect(screen.getByText('Private insurance')).toBeDefined()
  expect(screen.getByText('Comes by matatu')).toBeDefined()
  expect(await screen.findByText('KES 5,000 left')).toBeDefined()

  expect(rowsOf('Upcoming bookings')).toEqual([
    '14 Dec 2026, 10:00Laser sessionLilian ChebetWaiting',
    '4 Jan 2027, 10:00Laser sessionLilian ChebetBooked',
  ])
  expect(rowsOf('Visits')).toEqual([
    '11 Jan 2027, 10:00Laser sessionLilian ChebetCancelled',
    '20 Nov 2026, 10:00Laser sessionLilian ChebetDid not arrive',
    '2 Nov 2026, 10:00Laser sessionLilian ChebetDone',
  ])
})

test('shows a course with all its sessions', async () => {
  openApp('/patients/3')
  const heading = await screen.findByRole('heading', { name: 'Laser session course' })
  const course = within(heading.closest('section')!)

  expect(course.getByText('3 sessions with Lilian Chebet')).toBeDefined()
  expect(course.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    '2 NovSession 1 · Done',
    '14 DecSession 2 · Waiting',
    '4 JanSession 3 · Booked',
  ])
})

test('opens a family member', async () => {
  openApp('/patients/3')
  await userEvent.click(await screen.findByRole('link', { name: 'Brian Odhiambo' }))

  expect(await screen.findByRole('heading', { level: 1, name: 'Brian Odhiambo' })).toBeDefined()
  expect(await screen.findByText('No upcoming booking')).toBeDefined()
  expect(screen.queryByText('Unpaid bills')).toBeNull()
})

test('starts a new booking for this patient, and opens a booking', async () => {
  openApp('/patients/3')
  await userEvent.click(await screen.findByRole('button', { name: 'New booking' }))
  const dialog = within(screen.getByRole('dialog', { name: 'New booking' }))
  expect(dialog.getByRole('button', { name: 'Change' })).toBeDefined()
  await userEvent.click(dialog.getByRole('button', { name: 'Close' }))

  await userEvent.click(await screen.findByRole('button', { name: '14 Dec 2026, 10:00' }))
  expect(screen.getByRole('button', { name: 'Call in' })).toBeDefined()
})

test('says when the patient does not exist', async () => {
  openApp('/patients/999')

  expect((await screen.findByRole('alert')).textContent).toBe('Patient not found')
})

test('works out the age', () => {
  expect(findAge('1988-12-14', '2026-12-14')).toBe(38)
  expect(findAge('1988-12-15', '2026-12-14')).toBe(37)
})
