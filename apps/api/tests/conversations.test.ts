import request from 'supertest'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import { User } from '../src/modules/auth/models/user.model.ts'
import { ChatEvent } from '../src/modules/conversations/models/chat-event.model.ts'
import { Conversation } from '../src/modules/conversations/models/conversation.model.ts'
import { emptyTables } from './empty-tables.ts'
import { logIn } from './log-in.ts'

const api = request.agent(app)

const start = async () => (await api.post('/api/conversations')).body
const getMessages = (id: number) => api.get(`/api/conversations/${id}/messages`)

beforeAll(async () => {
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(emptyTables)
afterAll(() => sequelize.close())

test('starts conversations and lists the newest first', async () => {
  const response = await api.post('/api/conversations')
  const second = await start()

  expect(response.status).toBe(201)
  expect(response.body).toEqual({
    id: expect.any(Number),
    title: 'New conversation',
    createdAt: expect.any(String),
  })
  expect((await api.get('/api/conversations')).body).toEqual([second, response.body])
})

test('gives back only what the user saw, in order', async () => {
  const { id: conversationId } = await start()
  expect((await getMessages(conversationId)).body).toEqual([])

  const question = 'Can Daniel Maina go home?'
  const answer = 'Almost. He still has to pay KES 3,900.'
  await ChatEvent.bulkCreate([
    {
      conversationId,
      role: 'user',
      modelMessage: { role: 'user', content: question },
      shownText: question,
    },
    {
      conversationId,
      role: 'assistant',
      modelMessage: { role: 'assistant', tool_calls: [{ id: 'call_1' }] },
      shownText: null,
    },
    {
      conversationId,
      role: 'tool',
      modelMessage: { role: 'tool', content: '{"left":3900}' },
      shownText: null,
    },
    {
      conversationId,
      role: 'assistant',
      modelMessage: { role: 'assistant', content: answer },
      shownText: answer,
    },
  ])

  expect((await getMessages(conversationId)).body).toEqual([
    {
      id: expect.any(Number),
      role: 'user',
      text: question,
      a2ui: [],
      isOpen: false,
      createdAt: expect.any(String),
    },
    {
      id: expect.any(Number),
      role: 'assistant',
      text: answer,
      a2ui: [],
      isOpen: false,
      createdAt: expect.any(String),
    },
  ])
})

test("keeps someone else's conversation private", async () => {
  const other = await User.create({
    name: 'Someone Else',
    email: 'someone.else@dermacare.example',
    passwordHash: 'not-a-real-hash',
  })
  const { id } = await Conversation.create({ userId: other.id })

  expect((await api.get('/api/conversations')).body).toEqual([])
  expect((await getMessages(id)).status).toBe(404)

  await emptyTables()
  await other.destroy()
})

test('answers 404 for an unknown conversation', async () => {
  expect((await getMessages(999999)).status).toBe(404)
})
