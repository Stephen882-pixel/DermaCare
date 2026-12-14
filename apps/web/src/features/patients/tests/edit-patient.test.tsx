import type { PatientDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const brian: PatientDto = {
  id: 4,
  name: 'Brian Odhiambo',
  phone: '+254700000003',
  family: [],
  dateOfBirth: '2016-05-09',
  payer: 'private',
  notes: '',
}

let achieng: PatientDto
let sent: { method: string; path: string; body: object | null }[]

async function openDialog(button: string, title: string) {
  openApp('/patients/3')
  await userEvent.click(await screen.findByRole('button', { name: button }))
  return within(screen.getByRole('dialog', { name: title }))
}

beforeEach(() => {
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  sent = []
  achieng = { ...brian, id: 3, name: 'Achieng Odhiambo', dateOfBirth: '1988-11-25' }
  vi.stubGlobal('fetch', async (path: string, { method, body }: RequestInit) => {
    const data = body ? JSON.parse(String(body)) : null
    if (method !== 'GET') sent.push({ method: method!, path, body: data })
    if (method === 'PATCH') achieng = { ...achieng, ...data }
    if (method === 'POST') {
      achieng.family = [{ id: 4, name: brian.name, relationship: data.relationship }]
    }
    if (method === 'DELETE') achieng.family = []
    if (path.startsWith('/api/patients/3')) return Response.json(structuredClone(achieng))
    if (path.startsWith('/api/patients?')) return Response.json([brian])
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
})

test('edits the details, and sends only what changed', async () => {
  const dialog = await openDialog('Edit details', 'Edit details')
  expect(dialog.getByLabelText<HTMLInputElement>('Name').value).toBe('Achieng Odhiambo')

  await userEvent.selectOptions(dialog.getByLabelText('Pays with'), 'SHA')
  await userEvent.type(dialog.getByLabelText(/^Notes/), 'Prefers Saturdays')
  await userEvent.click(dialog.getByRole('button', { name: 'Save details' }))

  expect(await screen.findByText('Prefers Saturdays')).toBeDefined()
  expect(screen.getByText('SHA')).toBeDefined()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(sent).toEqual([
    {
      method: 'PATCH',
      path: '/api/patients/3',
      body: { payer: 'sha', notes: 'Prefers Saturdays' },
    },
  ])
})

test('sends nothing when nothing changed', async () => {
  const dialog = await openDialog('Edit details', 'Edit details')
  await userEvent.click(dialog.getByRole('button', { name: 'Save details' }))

  expect(screen.queryByRole('dialog')).toBeNull()
  expect(sent).toEqual([])
})

test('adds a family member and removes them again', async () => {
  const dialog = await openDialog('Change family', 'Family of Achieng Odhiambo')
  await userEvent.type(dialog.getByLabelText('Patient'), 'brian')
  await userEvent.click(await dialog.findByRole('button', { name: /^Brian Odhiambo/ }))
  await userEvent.selectOptions(
    dialog.getByLabelText('Who is Brian Odhiambo to Achieng Odhiambo?'),
    'Child',
  )
  await userEvent.click(dialog.getByRole('button', { name: 'Add to the family' }))

  await userEvent.click(await dialog.findByRole('button', { name: 'Remove Brian Odhiambo' }))
  await vi.waitFor(() =>
    expect(dialog.queryByRole('button', { name: 'Remove Brian Odhiambo' })).toBeNull(),
  )
  expect(sent).toEqual([
    {
      method: 'POST',
      path: '/api/patients/3/family',
      body: { relativeId: 4, relationship: 'child' },
    },
    { method: 'DELETE', path: '/api/patients/3/family/4', body: null },
  ])
})
