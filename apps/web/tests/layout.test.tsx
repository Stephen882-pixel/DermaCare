import { cleanup, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../src/shared/session.ts'
import { openApp } from './open-app.tsx'

beforeEach(() => {
  vi.stubGlobal('fetch', async () => Response.json([]))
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
