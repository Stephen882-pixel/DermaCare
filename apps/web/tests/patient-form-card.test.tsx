import { clinicCatalog, type AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatMessageDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../src/shared/session.ts'
import { openApp } from './open-app.tsx'

const formWith = (patient: object) =>
  ({
    version: '1.0',
    createSurface: {
      surfaceId: 'form',
      catalogId: clinicCatalog.id,
      components: [{ id: 'root', component: 'PatientForm', patient: { '@path': '/patient' } }],
      dataModel: { patient },
    },
  }) as AgentToRendererMessage

const message = (
  id: number,
  role: ChatMessageDto['role'],
  text: string,
  a2ui: AgentToRendererMessage[] = [],
): ChatMessageDto => ({ id, role, text, a2ui, createdAt: '2026-12-14T07:00:00.000Z' })

let saved: ChatMessageDto[]
let sent: { path: string; body: object }[]
let register: () => Response

const chat = () => within(screen.getByRole('log'))
const field = (label: string) => chat().getByLabelText<HTMLInputElement>(label)

function openForm(patient: object) {
  saved = [
    message(1, 'user', 'A new patient'),
    message(2, 'assistant', 'Sure.', [formWith(patient)]),
  ]
  openApp('/')
  return chat().findByRole('button', { name: 'Register patient' })
}

beforeEach(() => {
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  sent = []
  register = () => Response.json({ id: 41, name: 'Grace Wambui' }, { status: 201 })
  vi.stubGlobal('fetch', async (path: string, { method, body }: RequestInit) => {
    if (method === 'POST') sent.push({ path, body: JSON.parse(String(body)) })
    if (path === '/api/conversations') return Response.json([{ id: 1 }])
    if (path === '/api/conversations/1/messages') return Response.json(saved)
    if (path === '/api/patients' && method === 'POST') return register()
    if (path === '/api/chat/1/actions') {
      saved = [
        ...saved,
        message(3, 'user', 'Registered Grace Wambui'),
        message(4, 'assistant', 'Done.'),
      ]
      return new Response('data: {"type":"done"}\n\n')
    }
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.restoreAllMocks()
})

test('the user completes the form, registers the patient, and the assistant goes on', async () => {
  const button = await openForm({ name: 'Grace Wambui', phone: '0700 000 077', payer: 'sha' })
  expect(field('Name').value).toBe('Grace Wambui')
  expect(field('Pays with').value).toBe('sha')

  await userEvent.type(field('Date of birth'), '1990-04-02')
  await userEvent.click(button)

  expect(await chat().findByText('Done.')).toBeDefined()
  expect(sent[0]).toMatchObject({
    path: '/api/patients',
    body: { name: 'Grace Wambui', phone: '0700 000 077', dateOfBirth: '1990-04-02', payer: 'sha' },
  })
  expect(sent[1]).toMatchObject({
    path: '/api/chat/1/actions',
    body: { action: { name: 'patient_registered', context: { patientId: 41 } } },
  })
  expect(chat().getByText('This form is closed. Ask again for a new one.')).toBeDefined()
})

test('a mistake stays on the form, and the assistant hears nothing', async () => {
  const error = 'Use a number like 0700 000 001 or +254 700 000 001'
  register = () =>
    Response.json({ error: 'Check the form', fields: { phone: [error] } }, { status: 400 })
  await userEvent.click(await openForm({ name: 'Grace Wambui', phone: '12' }))

  expect(await chat().findByText(error)).toBeDefined()
  expect(field('Phone').value).toBe('12')
  expect(sent.map(({ path }) => path)).toEqual(['/api/patients'])
})

test('leaves a field empty when the assistant wrote something unusable', async () => {
  await openForm({ name: 5, phone: ['x'], dateOfBirth: 'in March', payer: 'SHA' })

  for (const label of ['Name', 'Phone', 'Date of birth', 'Pays with']) {
    expect(field(label).value).toBe('')
  }
})
