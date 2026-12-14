import type { CourseSessionDto, PatientDto, PractitionerDto, SlotDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const wanjiru: PatientDto = {
  id: 1,
  name: 'Wanjiru Njoroge',
  phone: '+254700000001',
  family: [],
  dateOfBirth: '1994-03-18',
  payer: 'self',
  notes: '',
}
const service = (id: number, name: string, minGapDays: number | null) => ({
  id,
  name,
  durationMinutes: 45,
  price: 8000,
  minGapDays,
  isInsured: false,
})
const lilian: PractitionerDto = {
  id: 4,
  name: 'Lilian Chebet',
  role: 'Skin therapist',
  services: [service(2, 'Review', null), service(7, 'Laser session', 28)],
  workingHours: [],
  absences: [],
}

const at = (date: string, time: string) => new Date(`${date}T${time}:00+03:00`).toISOString()
const slot = (date: string, time: string): SlotDto => ({
  startsAt: at(date, time),
  endsAt: at(date, time),
  practitioner: { id: 4, name: 'Lilian Chebet' },
})
const free = (date: string): CourseSessionDto => ({
  startsAt: at(date, '10:00'),
  isFree: true,
  otherTimes: [],
})

let sessions: CourseSessionDto[]
let previews: object[]
let booked: object[]
let answerBooking: () => Response

async function openDates() {
  openApp('/patients/1')
  await userEvent.click(await screen.findByRole('button', { name: 'Book a course' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Book a course' }))
  await userEvent.selectOptions(await dialog.findByLabelText('Treatment'), 'Laser session')
  await userEvent.selectOptions(dialog.getByLabelText('Sessions'), '3')
  await userEvent.click(await dialog.findByRole('button', { name: '10:00' }))
  await userEvent.click(dialog.getByRole('button', { name: 'See all 3 dates' }))
  await dialog.findByText('KES 24,000')
  return dialog
}
const bookButton = (dialog: Awaited<ReturnType<typeof openDates>>) =>
  dialog.getByRole<HTMLButtonElement>('button', { name: 'Book 3 sessions' })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-14T09:00:00+03:00') })
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  previews = []
  booked = []
  answerBooking = () => Response.json({ id: 1 }, { status: 201 })
  sessions = [
    free('2026-12-19'),
    {
      startsAt: at('2027-01-16', '10:00'),
      isFree: false,
      otherTimes: [slot('2027-01-16', '12:00'), slot('2027-01-16', '09:00')],
    },
    free('2027-02-13'),
  ]
  vi.stubGlobal('fetch', async (path: string, { body }: RequestInit) => {
    if (path === '/api/patients/1') return Response.json(wanjiru)
    if (path === '/api/practitioners') return Response.json([lilian])
    if (path.startsWith('/api/slots')) return Response.json([slot('2026-12-19', '10:00')])
    if (path === '/api/courses/preview') {
      previews.push(JSON.parse(String(body)))
      return Response.json({ sessions })
    }
    if (path === '/api/courses') {
      booked.push(JSON.parse(String(body)))
      return answerBooking()
    }
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.useRealTimers()
})

test('asks for a choice only where a date clashes, then books them all', async () => {
  const dialog = await openDates()
  expect(previews).toEqual([
    {
      patientId: 1,
      practitionerId: 4,
      serviceId: 7,
      firstSessionAt: at('2026-12-19', '10:00'),
      sessions: 3,
      gapWeeks: 4,
    },
  ])
  expect(dialog.getAllByRole('group', { name: /^Other times/ })).toHaveLength(1)
  expect(bookButton(dialog).disabled).toBe(true)

  const others = within(dialog.getByRole('group', { name: 'Other times on Sat 16 Jan' }))
  expect(others.getAllByRole('button').map((button) => button.textContent)).toEqual([
    '09:00',
    '12:00',
  ])
  await userEvent.click(others.getByRole('button', { name: '09:00' }))
  await userEvent.click(bookButton(dialog))

  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(booked).toEqual([
    {
      patientId: 1,
      practitionerId: 4,
      serviceId: 7,
      startTimes: [at('2026-12-19', '10:00'), at('2027-01-16', '09:00'), at('2027-02-13', '10:00')],
    },
  ])
})

test('offers only treatments that are given as a course, with the gap they need', async () => {
  openApp('/patients/1')
  await userEvent.click(await screen.findByRole('button', { name: 'Book a course' }))
  const treatment = await screen.findByLabelText('Treatment')
  await within(treatment).findByRole('option', { name: 'Laser session' })
  expect(within(treatment).queryByRole('option', { name: 'Review' })).toBeNull()

  await userEvent.selectOptions(treatment, 'Laser session')
  const weeks = within(screen.getByLabelText('Weeks between sessions')).getAllByRole('option')
  expect(weeks[0].textContent).toBe('4')
})

test('asks again when a chosen time is taken in the meantime', async () => {
  const dialog = await openDates()
  await userEvent.click(dialog.getByRole('button', { name: '09:00' }))
  answerBooking = () => {
    sessions[1].otherTimes = [slot('2027-01-16', '12:00')]
    return Response.json({ error: 'Session 2: already booked' }, { status: 409 })
  }
  await userEvent.click(bookButton(dialog))

  expect((await dialog.findByRole('alert')).textContent).toBe('Session 2: already booked')
  await vi.waitFor(() => expect(dialog.queryByRole('button', { name: '09:00' })).toBeNull())
  expect(bookButton(dialog).disabled).toBe(true)
})

test('explains a day without any free time', async () => {
  sessions[1].otherTimes = []
  const dialog = await openDates()

  expect(dialog.getByText(/^Nothing is free on this day/)).toBeDefined()
  expect(bookButton(dialog).disabled).toBe(true)
})
