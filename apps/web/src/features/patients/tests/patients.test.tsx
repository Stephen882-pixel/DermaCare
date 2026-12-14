import type { PatientSummaryDto } from '@dermacare/shared'
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const achieng: PatientSummaryDto = {
  id: 3,
  name: 'Achieng Odhiambo',
  phone: '+254700000003',
  family: [{ id: 4, name: 'Brian Odhiambo', relationship: 'child' }],
}
const mary: PatientSummaryDto = {
  id: 5,
  name: 'Mary Wambui',
  phone: '+254700000004',
  family: [],
}

let patients: PatientSummaryDto[]
let registered: object[]
let refusal: object | null

const rows = () =>
  screen
    .queryAllByRole('row')
    .slice(1)
    .map((row) => row.textContent)

async function fillIn(form: ReturnType<typeof within>) {
  await userEvent.type(form.getByLabelText('Phone'), '0700 000 099')
  await userEvent.type(form.getByLabelText('Date of birth'), '1990-04-02')
  await userEvent.selectOptions(form.getByLabelText('Pays with'), 'SHA')
  await userEvent.click(form.getByRole('button', { name: 'Register patient' }))
}

beforeEach(() => {
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  patients = [achieng, mary]
  registered = []
  refusal = null
  vi.stubGlobal('fetch', async (path: string, { method, body }: RequestInit) => {
    if (method === 'POST') {
      if (refusal) return Response.json(refusal, { status: 400 })
      const data = JSON.parse(String(body))
      registered.push(data)
      const patient = { ...data, id: 70, phone: '+254700000099', family: [] }
      patients.push(patient)
      return Response.json(patient, { status: 201 })
    }
    if (!path.startsWith('/api/patients')) return Response.json([])
    if (path === '/api/patients/70') return Response.json(patients.at(-1))
    const search = new URLSearchParams(path.split('?')[1]).get('search')!.toLowerCase()
    return Response.json(patients.filter(({ name }) => name.toLowerCase().includes(search)))
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
})

test('lists everyone, and narrows the list while typing', async () => {
  openApp('/patients')
  await screen.findByRole('table')
  expect(rows()).toEqual([
    'Achieng Odhiambo+254 700 000 003Child: Brian Odhiambo',
    'Mary Wambui+254 700 000 004',
  ])

  await userEvent.type(screen.getByLabelText('Search'), 'mary')
  await waitFor(() => expect(rows()).toEqual(['Mary Wambui+254 700 000 004']))
  await userEvent.type(screen.getByLabelText('Search'), 'x')
  expect(await screen.findByText('No patient found.')).toBeDefined()
})

test('starts with the search in the address', async () => {
  openApp('/patients?search=mary')

  await screen.findByRole('table')
  expect(rows()).toHaveLength(1)
})

test('registers a patient and opens their page', async () => {
  openApp('/patients')
  await userEvent.click(screen.getByRole('button', { name: 'Register patient' }))
  const form = within(screen.getByRole('dialog', { name: 'Register patient' }))
  await userEvent.type(form.getByLabelText('Name'), 'Zawadi Kendi')
  await fillIn(form)

  expect(await screen.findByRole('heading', { level: 1, name: 'Zawadi Kendi' })).toBeDefined()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(registered).toEqual([
    {
      name: 'Zawadi Kendi',
      phone: '0700 000 099',
      dateOfBirth: '1990-04-02',
      payer: 'sha',
      notes: '',
    },
  ])
})

test('shows what is wrong beside each field, and keeps what was filled in', async () => {
  refusal = {
    error: 'Some fields are not valid',
    fields: { name: ['Enter a name'], payer: ['Choose how the patient pays'] },
  }
  openApp('/patients')
  await userEvent.click(screen.getByRole('button', { name: 'Register patient' }))
  const form = within(screen.getByRole('dialog'))
  await userEvent.type(form.getByLabelText('Phone'), '0700 000 099')
  await userEvent.click(form.getByRole('button', { name: 'Register patient' }))

  expect(await form.findByText('Enter a name')).toBeDefined()
  expect(form.getByText('Choose how the patient pays')).toBeDefined()
  expect(form.getByLabelText<HTMLInputElement>('Phone').value).toBe('0700 000 099')
})

test('registers someone while booking, and carries on with them', async () => {
  openApp('/')
  await userEvent.click(await screen.findByRole('button', { name: 'New booking' }))
  const dialog = within(screen.getByRole('dialog', { name: 'New booking' }))
  await userEvent.type(dialog.getByLabelText('Patient'), 'Zawadi Kendi')
  await userEvent.click(await dialog.findByRole('button', { name: 'Register a new patient' }))

  expect(dialog.getByLabelText<HTMLInputElement>('Name').value).toBe('Zawadi Kendi')
  await fillIn(dialog)
  expect(await dialog.findByRole('button', { name: 'Change' })).toBeDefined()
  expect(dialog.getByText('Zawadi Kendi')).toBeDefined()
})
