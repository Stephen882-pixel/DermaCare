import type { AppointmentDto, PractitionerDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const review = {
  id: 2,
  name: 'Review',
  durationMinutes: 15,
  price: 2000,
  minGapDays: null,
  isInsured: true,
}
const practitioner = (id: number, name: string): PractitionerDto => ({
  id,
  name,
  role: 'Dermatologist',
  services: [review],
  workingHours: [{ isoWeekday: 1, startsAt: '08:00', endsAt: '17:00' }],
  absences: [],
})
const brian = {
  id: 4,
  name: 'Brian Odhiambo',
  phone: '+254700000003',
  family: [{ id: 3, name: 'Achieng Odhiambo', relationship: 'parent' }],
}
const startsAt = '2026-12-14T12:30:00.000Z'

const created = (changes: Partial<AppointmentDto>): AppointmentDto => ({
  id: 50,
  courseId: null,
  startsAt,
  endsAt: '2026-12-14T12:45:00.000Z',
  status: 'booked',
  onlyWithPractitioner: false,
  checkedInAt: null,
  calledInAt: null,
  patient: brian,
  practitioner: { id: 2, name: 'Dr. Samuel Otieno' },
  service: review,
  ...changes,
})

let posts: { path: string; body: object }[]
let answerWalkIn: () => Response

async function openDialog() {
  openApp('/')
  await userEvent.click(await screen.findByRole('button', { name: 'New booking' }))
  return within(screen.getByRole('dialog', { name: 'New booking' }))
}

async function choosePatientAndService() {
  const dialog = await openDialog()
  await userEvent.type(dialog.getByLabelText('Patient'), 'achieng')
  await userEvent.click(await dialog.findByRole('button', { name: /^Brian Odhiambo/ }))
  await userEvent.selectOptions(dialog.getByLabelText('Service'), 'Review, 15 min')
  return dialog
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-14T10:00:00+03:00') })
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  posts = []
  vi.stubGlobal('fetch', async (path: string, { method, body }: RequestInit) => {
    if (method === 'POST') posts.push({ path, body: JSON.parse(String(body)) })
    if (path === '/api/practitioners') {
      return Response.json([
        practitioner(1, 'Dr. Njeri Kamau'),
        practitioner(2, 'Dr. Samuel Otieno'),
      ])
    }
    if (path.startsWith('/api/patients')) {
      return Response.json(path.endsWith('search=achieng') ? [brian] : [])
    }
    if (path.startsWith('/api/slots')) {
      return Response.json([
        { startsAt, endsAt: startsAt, practitioner: { id: 2, name: 'Dr. Samuel Otieno' } },
      ])
    }
    if (path === '/api/waiting-room') return answerWalkIn()
    if (path.endsWith('/message')) {
      return Response.json({ kind: 'booked', phone: brian.phone, text: 'Brian is booked.' })
    }
    return method === 'POST' ? Response.json(created({})) : Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.useRealTimers()
})

test('finds a child by the name of the mother, and says when nobody is found', async () => {
  const dialog = await openDialog()
  expect(document.activeElement).toBe(dialog.getByLabelText('Patient'))

  await userEvent.type(dialog.getByLabelText('Patient'), 'achieng')
  expect((await dialog.findByRole('listitem')).textContent).toBe(
    'Brian Odhiambo+254 700 000 003 · Parent: Achieng Odhiambo',
  )
  await userEvent.type(dialog.getByLabelText('Patient'), 'x')
  expect(await dialog.findByText('No patient found.')).toBeDefined()
})

test('books a time and then shows the message', async () => {
  const dialog = await choosePatientAndService()
  await userEvent.click(await dialog.findByRole('button', { name: '15:30' }))
  await userEvent.click(dialog.getByLabelText('Only wants to see Dr. Samuel Otieno'))
  await userEvent.click(dialog.getByRole('button', { name: 'Book 14 Dec at 15:30' }))

  const panel = within(await screen.findByRole('dialog', { name: 'Brian Odhiambo' }))
  expect(await panel.findByLabelText('Message to +254 700 000 003')).toBeDefined()
  expect(posts).toEqual([
    {
      path: '/api/appointments',
      body: { patientId: 4, serviceId: 2, practitionerId: 2, startsAt, onlyWithPractitioner: true },
    },
  ])
})

test('adds a walk-in, who is waiting at once', async () => {
  answerWalkIn = () => Response.json(created({ status: 'waiting' }))
  const dialog = await choosePatientAndService()
  await userEvent.click(dialog.getByRole('button', { name: 'Walk-in, here now' }))
  await userEvent.click(dialog.getByRole('button', { name: 'Add to the waiting room' }))

  const panel = within(await screen.findByRole('dialog', { name: 'Brian Odhiambo' }))
  expect(panel.getByRole('button', { name: 'Call in' })).toBeDefined()
  expect(posts).toEqual([{ path: '/api/waiting-room', body: { patientId: 4, serviceId: 2 } }])
})

test('explains why a walk-in is not possible, and keeps what was filled in', async () => {
  answerWalkIn = () => Response.json({ error: 'There is no free time left today' }, { status: 409 })
  const dialog = await choosePatientAndService()
  await userEvent.click(dialog.getByRole('button', { name: 'Walk-in, here now' }))
  await userEvent.selectOptions(dialog.getByLabelText('With'), 'Dr. Samuel Otieno')
  await userEvent.click(dialog.getByRole('button', { name: 'Add to the waiting room' }))

  expect((await dialog.findByRole('alert')).textContent).toBe('There is no free time left today')
  expect(dialog.getByText('Brian Odhiambo')).toBeDefined()
  expect(posts[0].body).toEqual({ patientId: 4, serviceId: 2, practitionerId: 2 })
})
