import type { ChatMessageDto, ChatStreamDto } from '@dermacare/shared'
import type { AddressInfo } from 'node:net'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { app } from '../src/app.ts'
import { config } from '../src/config.ts'
import { sequelize } from '../src/database/sequelize.ts'
import { emptyTables } from './empty-tables.ts'
import { answerWith, fakeDeepSeek, seenRequests, wasClosedEarly } from './fake-deepseek.ts'
import { logIn } from './log-in.ts'

const server = app.listen(0)
const url = `http://localhost:${(server.address() as AddressInfo).port}/api`
let headers: Record<string, string>
let conversationId: number

const post = (path: string, body: object = {}, signal?: AbortSignal) =>
  fetch(`${url}${path}`, { method: 'POST', headers, body: JSON.stringify(body), signal })
const send = (text: string) => post(`/chat/${conversationId}/messages`, { text })

async function readEvents(response: Response): Promise<ChatStreamDto[]> {
  const lines = (await response.text()).split('\n')
  return lines
    .filter((line) => line.startsWith('data: '))
    .map((line) => JSON.parse(line.slice('data: '.length)))
}

async function getMessages() {
  const response = await fetch(`${url}/conversations/${conversationId}/messages`, { headers })
  const messages: ChatMessageDto[] = await response.json()
  return messages.map(({ role, text }) => [role, text])
}

beforeAll(async () => {
  await new Promise<void>((resolve) => fakeDeepSeek.listen(5998, resolve))
  headers = { Authorization: `Bearer ${await logIn()}`, 'Content-Type': 'application/json' }
})
beforeEach(async () => {
  await emptyTables()
  seenRequests.length = 0
  conversationId = (await (await post('/conversations')).json()).id
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
})
afterAll(async () => {
  server.close()
  fakeDeepSeek.close()
  await sequelize.close()
})

describe('POST /api/chat/:id/messages', () => {
  test('streams the answer piece by piece, and saves the conversation', async () => {
    answerWith({ pieces: ['Good ', 'morning, ', 'Wambui.'] })
    const response = await send(' Hello ')

    expect(response.headers.get('content-type')).toBe('text/event-stream')
    expect(await readEvents(response)).toEqual([
      { type: 'text', text: 'Good' },
      { type: 'text', text: ' morning,' },
      { type: 'text', text: ' Wambui.' },
      { type: 'done' },
    ])
    expect(await getMessages()).toEqual([
      ['user', 'Hello'],
      ['assistant', 'Good morning, Wambui.'],
    ])
  })

  test('sends the instructions and the whole conversation, with thinking turned off', async () => {
    answerWith({ pieces: ['First answer'] })
    await (await send('First question')).text()
    await (await send('Second question')).text()

    const { model, stream, thinking, messages } = seenRequests[1]
    expect({ model, stream, thinking }).toEqual({
      model: 'deepseek-flash',
      stream: true,
      thinking: { type: 'disabled' },
    })
    expect(messages[0].role).toBe('system')
    expect(messages[0].content).toContain('Never give medical advice')
    expect(messages.slice(1)).toEqual([
      { role: 'user', content: 'First question' },
      { role: 'assistant', content: 'First answer' },
      { role: 'user', content: 'Second question' },
    ])
  })

  test('names the conversation after the first message', async () => {
    answerWith({ pieces: ['Yes'] })
    await (await send('Can Daniel Maina go home?')).text()
    await (await send('And Grace?')).text()

    const conversations = await (await fetch(`${url}/conversations`, { headers })).json()
    expect(conversations[0].title).toBe('Can Daniel Maina go home?')
  })

  test.each([
    [401, 'The assistant is not set up correctly: its DeepSeek key is not accepted.'],
    [402, 'The assistant has no DeepSeek credit left.'],
    [422, 'The assistant did not answer. Try again.'],
  ])('explains problem %i of DeepSeek, and keeps the question', async (status, error) => {
    answerWith({ status })
    const response = await send('Hello')

    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ error })
    expect(await getMessages()).toEqual([['user', 'Hello']])
  })

  test('says so when the key is missing, without calling DeepSeek', async () => {
    const key = config.DEEPSEEK_API_KEY
    config.DEEPSEEK_API_KEY = ''
    const response = await send('Hello')
    config.DEEPSEEK_API_KEY = key

    expect(response.status).toBe(503)
    expect((await response.json()).error).toContain('DEEPSEEK_API_KEY is missing')
    expect(seenRequests).toEqual([])
  })

  test('keeps the part that arrived when DeepSeek breaks off', async () => {
    answerWith({ pieces: ['Half an ans'], breakAfter: true })

    expect(await readEvents(await send('Hello'))).toEqual([
      { type: 'text', text: 'Half an ans' },
      { type: 'error', error: 'The assistant did not answer. Try again.' },
    ])
    expect(await getMessages()).toEqual([
      ['user', 'Hello'],
      ['assistant', 'Half an ans'],
    ])
  })

  test('stops DeepSeek when the user leaves', async () => {
    answerWith({ pieces: ['A long'], waitForever: true })
    const connection = new AbortController()
    const path = `/chat/${conversationId}/messages`
    const response = await post(path, { text: 'Hello' }, connection.signal)
    expect(response.status).toBe(200)
    connection.abort()

    await vi.waitFor(() => expect(wasClosedEarly()).toBe(true))
    await vi.waitFor(async () => expect((await getMessages())[1]).toEqual(['assistant', 'A long']))
  })

  test('refuses an empty message and an unknown conversation', async () => {
    expect((await (await send(' ')).json()).fields).toEqual({ text: ['Write a message'] })
    expect((await post('/chat/999999/messages', { text: 'Hello' })).status).toBe(404)
    expect(seenRequests).toEqual([])
  })
})
