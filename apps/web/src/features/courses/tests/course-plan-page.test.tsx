import type { CoursePlanDto } from '@dermacare/shared'
import { cleanup, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const times = ['2026-12-19T07:00:00.000Z', '2027-01-16T07:00:00.000Z']
const laser = { id: 7, name: 'Laser session' }
const wanjiru = { id: 1, name: 'Wanjiru Njoroge' }
const lilian = { id: 4, name: 'Lilian Chebet' }

let plan: CoursePlanDto
let booked: object[]

beforeEach(() => {
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  booked = []
  plan = {
    id: 3,
    patient: wanjiru,
    practitioner: lilian,
    service: { ...laser, price: 8000 },
    firstSessionAt: times[0],
    sessions: 2,
    gapWeeks: 4,
    course: null,
  }
  vi.stubGlobal('fetch', async (path: string, { body }: RequestInit) => {
    if (path === '/api/courses/plans/3') return Response.json(plan)
    if (path === '/api/courses/preview') {
      const sessions = times.map((startsAt) => ({ startsAt, isFree: true, otherTimes: [] }))
      return Response.json({ gapWeeks: 4, sessions })
    }
    if (path === '/api/courses/plans/3/book') {
      const { startTimes } = JSON.parse(String(body))
      booked.push(startTimes)
      const sessions = times.map((startsAt, index) => ({
        id: index + 1,
        startsAt,
        endsAt: startsAt,
        status: 'booked' as const,
        onlyWithPractitioner: false,
        courseId: 9,
        checkedInAt: null,
        calledInAt: null,
        patient: { ...wanjiru, phone: '+254700000001' },
        practitioner: lilian,
        service: laser,
      }))
      plan = { ...plan, course: { id: 9, patient: wanjiru, service: laser, sessions } }
      return Response.json(plan)
    }
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
})

test('books the course from the plan, then shows the booked sessions', async () => {
  openApp('/course-plans/3')
  await screen.findByRole('heading', { name: '2 sessions for Wanjiru Njoroge' })
  expect(screen.getByText(/^Nothing is booked yet/)).toBeDefined()
  expect(await screen.findByText('KES 16,000')).toBeDefined()

  await userEvent.click(screen.getByRole('button', { name: 'Book 2 sessions' }))

  expect(await screen.findByText('Booked.')).toBeDefined()
  expect(screen.getByText('2 sessions with Lilian Chebet')).toBeDefined()
  expect(screen.queryByRole('button', { name: 'Book 2 sessions' })).toBeNull()
  expect(booked).toEqual([times])
})
