import type { ChatMessageDto, ChatStreamDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

type AnswerStream = { send: (event: ChatStreamDto) => void; close: () => void }

let saved: Record<number, ChatMessageDto[]>
let ids: number[]
let sent: string[]
let answer: AnswerStream
let refusal: string | null
let wasStopped: boolean

const message = (role: ChatMessageDto['role'], text: string): ChatMessageDto => ({
  id: Math.random(),
  role,
  text,
  a2ui: [],
  isOpen: false,
  createdAt: '2026-12-14T07:00:00.000Z',
})

function openAnswer(signal: AbortSignal) {
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      answer = {
        send: (event) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)),
        close: () => controller.close(),
      }
      signal.addEventListener('abort', () => {
        wasStopped = true
        controller.error(new DOMException('Aborted', 'AbortError'))
      })
    },
  })
  return new Response(body)
}

const panel = () => within(screen.getByRole('complementary', { name: 'Assistant' }))
const chat = () =>
  [...screen.getByRole('log').querySelectorAll('.chat-user, .chat-assistant, .chat-working')].map(
    (item) => item.textContent,
  )
const ask = (text: string) =>
  userEvent.type(panel().getByPlaceholderText('Ask or tell DermaCare'), `${text}{Enter}`)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-14T10:00:00+03:00') })
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  saved = {}
  ids = []
  sent = []
  refusal = null
  wasStopped = false
  vi.stubGlobal('fetch', async (path: string, { method, body, signal }: RequestInit) => {
    const id = Number(path.split('/')[3])
    if (path === '/api/conversations' && method === 'POST') {
      ids.unshift(ids.length + 1)
      saved[ids[0]] = []
      return Response.json({ id: ids[0] }, { status: 201 })
    }
    if (path === '/api/conversations') return Response.json(ids.map((item) => ({ id: item })))
    if (path.startsWith('/api/conversations/')) return Response.json(saved[id])
    if (path.startsWith('/api/chat/')) {
      const { text } = JSON.parse(String(body))
      sent.push(`${id}: ${text}`)
      saved[id].push(message('user', text))
      if (refusal) return Response.json({ error: refusal }, { status: 503 })
      return openAnswer(signal!)
    }
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.useRealTimers()
})

test('greets by name, and asks a suggested question', async () => {
  openApp('/')
  expect(await panel().findByText('Good morning, Wambui.')).toBeDefined()
  await userEvent.click(panel().getByRole('button', { name: 'Can Daniel Maina go home?' }))

  await vi.waitFor(() => expect(sent).toEqual(['1: Can Daniel Maina go home?']))
  expect(panel().queryByText('Good morning, Wambui.')).toBeNull()
})

test('shows the answer while it is being written, and keeps it on other pages', async () => {
  openApp('/')
  await panel().findByText('Good morning, Wambui.')
  await ask('Hello')
  await vi.waitFor(() => expect(sent).toEqual(['1: Hello']))
  expect(chat()).toEqual(['Hello', 'Thinking…'])

  answer.send({ type: 'text', text: 'Let me look that up.' })
  await vi.waitFor(() => expect(chat()).toEqual(['Hello', 'Let me look that up.']))
  answer.send({ type: 'working', text: 'Looking for the patient' })
  await vi.waitFor(() => expect(chat()).toEqual(['Hello', 'Looking for the patient…']))
  answer.send({ type: 'text', text: 'Good ' })
  await vi.waitFor(() => expect(chat()).toEqual(['Hello', 'Good ']))
  answer.send({ type: 'text', text: 'morning.' })
  await vi.waitFor(() => expect(chat()).toEqual(['Hello', 'Good morning.']))

  saved[1].push(message('assistant', 'Good morning.'))
  answer.send({ type: 'done' })
  answer.close()
  expect(await panel().findByRole('button', { name: 'Send' })).toBeDefined()

  await userEvent.click(screen.getByRole('link', { name: 'Patients' }))
  expect(chat()).toEqual(['Hello', 'Good morning.'])
})

test('opens the last conversation again, and can start a new one', async () => {
  ids = [2, 1]
  saved = { 1: [message('user', 'Old')], 2: [message('user', 'Hi'), message('assistant', 'Hello')] }
  openApp('/')
  await vi.waitFor(() => expect(chat()).toEqual(['Hi', 'Hello']))

  await userEvent.click(panel().getByRole('button', { name: 'New chat' }))
  expect(panel().getByText('Good morning, Wambui.')).toBeDefined()
  await ask('Something new')
  await vi.waitFor(() => expect(sent).toEqual(['3: Something new']))
})

test('can stop an answer', async () => {
  openApp('/')
  await panel().findByText('Good morning, Wambui.')
  await ask('Hello')
  await vi.waitFor(() => expect(sent).toHaveLength(1))
  saved[1].push(message('assistant', 'A long'))
  await userEvent.click(panel().getByRole('button', { name: 'Stop' }))

  expect(await panel().findByRole('button', { name: 'Send' })).toBeDefined()
  expect(wasStopped).toBe(true)
  expect(chat()).toEqual(['Hello', 'A long'])
  expect(panel().queryByRole('alert')).toBeNull()
})

test('explains a problem and keeps the question', async () => {
  refusal = 'The assistant has no DeepSeek credit left.'
  openApp('/')
  await panel().findByText('Good morning, Wambui.')
  await ask('Hello')

  expect((await panel().findByRole('alert')).textContent).toBe(refusal)
  await vi.waitFor(() => expect(chat()).toEqual(['Hello']))
})

test('explains when an answer breaks off', async () => {
  openApp('/')
  await panel().findByText('Good morning, Wambui.')
  await ask('Hello')
  await vi.waitFor(() => expect(sent).toHaveLength(1))
  answer.send({ type: 'error', error: 'The assistant did not answer. Try again.' })

  expect((await panel().findByRole('alert')).textContent).toBe(
    'The assistant did not answer. Try again.',
  )
})

test('links to a plan under the answer', async () => {
  ids = [1]
  saved = { 1: [message('user', 'Sort it out'), message('assistant', 'Ready.\n\n/plans/42')] }
  openApp('/')

  const link = await panel().findByRole('link', { name: 'Open the plan' })
  expect(link.getAttribute('href')).toBe('/plans/42')
})
