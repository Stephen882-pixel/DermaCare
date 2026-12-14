import { cleanup, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../session.ts'
import { openApp } from '../../../testing/open-app.tsx'

beforeEach(() => {
  const numbers = { patientsSeen: 0, averageWaitMinutes: null, missed: 0, collected: 0 }
  const overview = { total: numbers, days: [], practitioners: [], missedWithoutNewBooking: [] }
  vi.stubGlobal('fetch', async (path: string) =>
    Response.json(path.startsWith('/api/overview') ? overview : []),
  )
  setSession({
    token: 'a-token',
    user: { id: 1, name: 'Wambui Kariuki', email: 'wambui@dermacare.example' },
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
})

test('the menu opens each page and marks where you are', async () => {
  openApp('/')

  for (const name of ['Patients', 'Billing', 'Overview', 'Today']) {
    const link = screen.getByRole('link', { name })
    await userEvent.click(link)

    expect(screen.getAllByRole('link', { current: 'page' })).toEqual([link])
    expect(document.title).toBe(`${name} · DermaCare`)
  }
})

test('an unknown address opens Today', () => {
  openApp('/nothing-here')

  expect(document.title).toBe('Today · DermaCare')
})
