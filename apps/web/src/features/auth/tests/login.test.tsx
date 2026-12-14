import { cleanup, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { getSession, setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'
import { api } from '../../../shared/api.ts'

const session = {
  token: 'a-token',
  user: { id: 1, name: 'Wambui Kariuki', email: 'wambui@dermacare.example' },
}

const fetchMock = vi.fn<typeof fetch>()

const answer = (body: object, status = 200) =>
  fetchMock.mockResolvedValueOnce(Response.json(body, { status }))

async function logIn() {
  await userEvent.type(screen.getByLabelText('Email'), 'wambui@dermacare.example')
  await userEvent.type(screen.getByLabelText('Password'), 'secret')
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
}

beforeEach(() => {
  fetchMock.mockImplementation(async () => Response.json([]))
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  cleanup()
  fetchMock.mockReset()
  setSession(null)
})

test('asks to log in first, then opens the page', async () => {
  openApp('/')
  answer(session)
  await logIn()

  expect(await screen.findByText('Wambui Kariuki')).toBeDefined()
  expect(fetchMock.mock.calls[0][1]?.body).toBe(
    JSON.stringify({ email: 'wambui@dermacare.example', password: 'secret' }),
  )
})

test('explains a wrong password', async () => {
  openApp('/login')
  answer({ error: 'Wrong email or password' }, 401)
  await logIn()

  expect((await screen.findByRole('alert')).textContent).toBe('Wrong email or password')
})

test('shows what is wrong beside the field', async () => {
  openApp('/login')
  answer({ error: 'Some fields are not valid', fields: { email: ['Invalid email address'] } }, 400)
  await logIn()

  await screen.findByText('Invalid email address')
  expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByLabelText('Password').getAttribute('aria-invalid')).toBe('false')
})

test('says so when the server cannot be reached', async () => {
  openApp('/login')
  fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
  await logIn()

  expect((await screen.findByRole('alert')).textContent).toContain('cannot be reached')
})

test('stays logged in until logging out', async () => {
  setSession(session)
  openApp('/login')
  expect(localStorage.getItem('dermacare.session')).toContain('a-token')

  await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
  expect(screen.getByRole('heading', { name: 'Log in' })).toBeDefined()
  expect(localStorage.getItem('dermacare.session')).toBeNull()
})

test('sends the token, and logs out when it has expired', async () => {
  setSession(session)
  answer({ error: 'Please log in again' }, 401)

  await expect(api('/patients')).rejects.toThrow('Please log in again')
  expect(fetchMock.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer a-token' })
  expect(getSession()).toBeNull()
})
