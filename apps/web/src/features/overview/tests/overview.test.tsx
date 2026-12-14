import { clinicCatalog } from '@dermacare/catalog'
import type { AppointmentDto, ChatMessageDto, NumbersDto, OverviewDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const numbers = (patientsSeen: number, changes: Partial<NumbersDto> = {}): NumbersDto => ({
  patientsSeen,
  averageWaitMinutes: patientsSeen > 0 ? 12 : null,
  missed: 0,
  collected: patientsSeen * 1000,
  ...changes,
})

const missed: AppointmentDto = {
  id: 7,
  courseId: null,
  startsAt: '2026-12-08T07:30:00.000Z',
  endsAt: '2026-12-08T07:45:00.000Z',
  status: 'missed',
  onlyWithPractitioner: false,
  checkedInAt: null,
  calledInAt: null,
  patient: { id: 3, name: 'Kiprop Mutua', phone: '+254700000057' },
  practitioner: { id: 1, name: 'Dr. Njeri Kamau' },
  service: { id: 2, name: 'Review' },
}

let overview: OverviewDto
let requested: string[]
let answers: ChatMessageDto[]

const bars = () =>
  within(screen.getByRole('region', { name: 'Patients seen each day' }))
    .getAllByRole('listitem')
    .map((bar) => [bar.textContent, bar.dataset.busiest])
const rowsOf = (title: string) =>
  within(screen.getByRole('region', { name: title }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-10T10:00:00+03:00') })
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  requested = []
  answers = []
  overview = {
    total: numbers(13, { missed: 1 }),
    days: [
      { date: '2026-12-07', ...numbers(5) },
      { date: '2026-12-08', ...numbers(8, { missed: 1 }) },
      ...['09', '10', '11', '12', '13'].map((day) => ({ date: `2026-12-${day}`, ...numbers(0) })),
    ],
    practitioners: [{ id: 1, name: 'Dr. Njeri Kamau', ...numbers(13, { missed: 1 }) }],
    missedWithoutNewBooking: [missed],
  }
  vi.stubGlobal('fetch', async (path: string) => {
    if (path.startsWith('/api/overview')) {
      requested.push(path)
      return Response.json(overview)
    }
    if (path === '/api/conversations') return Response.json(answers.length > 0 ? [{ id: 1 }] : [])
    if (path === '/api/conversations/1/messages') return Response.json(answers)
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.useRealTimers()
})

test('shows this week, with the busiest day marked and without a quiet Sunday', async () => {
  openApp('/overview')
  await screen.findByRole('region', { name: 'Patients seen each day' })

  expect(requested).toEqual(['/api/overview?from=2026-12-07&to=2026-12-13'])
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('This week')
  expect(screen.getByText('Monday 7 December to Saturday 12 December')).toBeDefined()
  expect(screen.getAllByRole('definition').map((item) => item.textContent)).toEqual([
    '13',
    'KES 13,000',
    '12 min',
    '1 of 14',
  ])
  expect(bars()).toEqual([
    ['5Mon', 'false'],
    ['8Tue', 'true'],
    ['0Wed', 'false'],
    ['0Thu', 'false'],
    ['0Fri', 'false'],
    ['0Sat', 'false'],
  ])
})

test('gives the numbers per practitioner and per day', async () => {
  openApp('/overview')
  await screen.findByRole('region', { name: 'By day' })

  expect(rowsOf('By practitioner')).toEqual(['Dr. Njeri Kamau1312 min113,000'])
  expect(rowsOf('By day').slice(1, 3)).toEqual([
    'Tuesday 8 December812 min18,000',
    'Wednesday 9 December0–00',
  ])
})

test('goes to earlier weeks and back', async () => {
  openApp('/overview')
  expect(screen.queryByRole('button', { name: 'Next week' })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Previous week' }))
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Last week')

  await userEvent.click(screen.getByRole('button', { name: 'Previous week' }))
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Week of 23 Nov')
  await vi.waitFor(() =>
    expect(requested.at(-1)).toBe('/api/overview?from=2026-11-23&to=2026-11-29'),
  )

  await userEvent.click(screen.getByRole('button', { name: 'This week' }))
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('This week')
})

test('opens the free times for someone who did not arrive', async () => {
  openApp('/overview')
  await userEvent.click(
    await screen.findByRole('button', { name: 'Offer Kiprop Mutua a new time' }),
  )

  const panel = within(screen.getByRole('dialog', { name: 'Kiprop Mutua' }))
  expect(panel.getByRole('group', { name: 'Day' })).toBeDefined()
})

test('draws a week as a card in the chat, from nothing but its Monday', async () => {
  const card = {
    version: '1.0' as const,
    createSurface: {
      surfaceId: 'week',
      catalogId: clinicCatalog.id,
      components: [{ id: 'root', component: 'WeekChart', week: '2026-12-07' }],
    },
  }
  answers = [
    { id: 1, role: 'assistant', text: 'A good week.', a2ui: [card], isOpen: false, createdAt: '' },
  ]
  openApp('/')

  expect(await screen.findByRole('heading', { name: 'This week' })).toBeDefined()
  expect(requested).toEqual(['/api/overview?from=2026-12-07&to=2026-12-13'])
  expect(bars()[1]).toEqual(['8Tue', 'true'])
  expect(screen.getByRole('link', { name: 'Open the overview' }).getAttribute('href')).toBe(
    '/overview?week=2026-12-07',
  )
})
