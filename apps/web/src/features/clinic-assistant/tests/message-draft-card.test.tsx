import { clinicCatalog, type AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatMessageDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const card = {
  version: '1.0',
  createSurface: {
    surfaceId: 'message',
    catalogId: clinicCatalog.id,
    components: [
      {
        id: 'root',
        component: 'MessageDraft',
        bookingIds: [12, 15],
        text: { '@path': '/text' },
      },
    ],
    dataModel: { text: 'DermaCare: we are late.' },
    sendDataModel: true,
  },
} as AgentToRendererMessage

const recipients = [
  { appointmentId: 12, patient: { id: 1, name: 'Grace Omondi' }, phone: '+254700000001' },
  { appointmentId: 15, patient: { id: 2, name: 'Wangari Waweru' }, phone: '+254700000002' },
]

let saved: ChatMessageDto[]
let sent: { path: string; body: object }[]
let send: () => Response

const chat = () => within(screen.getByRole('log'))

beforeEach(() => {
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  saved = [
    { id: 1, role: 'assistant', text: 'Here it is.', a2ui: [card], isOpen: true, createdAt: '' },
  ]
  sent = []
  send = () => Response.json([{ id: 31 }, { id: 32 }], { status: 201 })
  vi.stubGlobal('fetch', async (path: string, { method, body }: RequestInit) => {
    if (method === 'POST') sent.push({ path, body: JSON.parse(String(body)) })
    if (path === '/api/conversations') return Response.json([{ id: 1 }])
    if (path === '/api/conversations/1/messages') return Response.json(saved)
    if (path === '/api/messages/recipients?appointmentIds=12,15') return Response.json(recipients)
    if (path === '/api/messages') return send()
    if (path === '/api/chat/1/actions') {
      saved = saved.map((message) => ({ ...message, isOpen: false }))
    }
    if (path.startsWith('/api/chat/')) return new Response('data: {"type":"done"}\n\n')
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.restoreAllMocks()
})

test('shows who gets the message, and sends the text as the user changed it', async () => {
  openApp('/')
  const text = await chat().findByLabelText<HTMLTextAreaElement>('Text')
  expect(text.value).toBe('DermaCare: we are late.')
  expect(chat().getByText(/Grace Omondi.*, Wangari Waweru/)).toBeDefined()
  await userEvent.type(text, ' Sorry!')
  expect(sent).toEqual([])
  await userEvent.click(chat().getByRole('button', { name: 'Send to 2 patients' }))

  expect(await chat().findByText(/This draft is closed/)).toBeDefined()
  expect(sent).toMatchObject([
    {
      path: '/api/messages',
      body: { appointmentIds: [12, 15], text: 'DermaCare: we are late. Sorry!' },
    },
    {
      path: '/api/chat/1/actions',
      body: { action: { name: 'message_sent', context: { messageIds: [31, 32] } } },
    },
  ])
})

test('tells the assistant what the user changed, with the next question', async () => {
  openApp('/')
  await userEvent.type(await chat().findByLabelText('Text'), ' Sorry!')
  await userEvent.type(screen.getByPlaceholderText('Ask or tell DermaCare'), 'Shorter{Enter}')

  expect(sent[0].body).toMatchObject({
    text: 'Shorter',
    a2uiRendererDataModel: { surfaces: { message: { text: 'DermaCare: we are late. Sorry!' } } },
  })
})

test('keeps the draft when sending did not work', async () => {
  send = () => Response.json({ error: 'Booking not found' }, { status: 404 })
  openApp('/')
  await userEvent.click(await chat().findByRole('button', { name: 'Send to 2 patients' }))

  expect(await chat().findByText('Booking not found')).toBeDefined()
  expect(chat().getByLabelText<HTMLTextAreaElement>('Text').value).toBe('DermaCare: we are late.')
  expect(sent).toHaveLength(1)
})
