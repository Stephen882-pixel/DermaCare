import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { z } from 'zod'
import { sequelize } from '../src/database/sequelize.ts'
import type { Connector } from '../src/modules/assistant/connector.ts'
import { answerMessage } from '../src/modules/assistant/services/chat.service.ts'
import { defineTool } from '../src/modules/assistant/tools/tool.ts'
import { startConversation } from '../src/modules/conversations/services/conversation.service.ts'
import { emptyTables } from './empty-tables.ts'
import { answerWith, fakeDeepSeek, seenRequests } from './fake-deepseek.ts'
import { logIn } from './log-in.ts'

const library: Connector = {
  tools: [
    defineTool({
      name: 'find_book',
      description: 'Find a book by its title.',
      working: 'Looking on the shelves',
      input: z.object({ title: z.string() }),
      run: async ({ title }) => ({ title, isLent: false }),
    }),
  ],
  writeInstructions: async () => 'You are the assistant of a library.',
}

beforeAll(async () => {
  await new Promise<void>((resolve) => fakeDeepSeek.listen(5998, resolve))
  await logIn()
})
beforeEach(async () => {
  await emptyTables()
  seenRequests.length = 0
})
afterAll(async () => {
  fakeDeepSeek.close()
  await sequelize.close()
})

async function ask(text: string) {
  const { id } = await startConversation(1)
  const question = { shown: text, written: text }
  const events = answerMessage(library, 1, id, question, new AbortController().signal)
  return Array.fromAsync(events)
}

test('the assistant works for another app, with the tools and instructions of that app', async () => {
  answerWith(
    { calls: [{ name: 'find_book', input: { title: 'Dune' } }] },
    { pieces: ['It is in.'] },
  )

  expect(await ask('Is Dune in?')).toEqual([
    { type: 'working', text: 'Looking on the shelves' },
    { type: 'text', text: 'It is in.' },
  ])
  const [first, second] = seenRequests
  expect(first.tools.map((tool) => tool.function.name)).toEqual(['find_book'])
  expect(first.messages[0].content).toMatch(/^You are the assistant of a library\./)
  expect(second.messages.at(-1)!.content).toBe('{"title":"Dune","isLent":false}')
})

test('it cannot use a tool of the clinic there', async () => {
  answerWith(
    { calls: [{ name: 'find_patient', input: { search: 'Daniel' } }] },
    { pieces: ['No.'] },
  )
  await ask('Find Daniel')

  expect(seenRequests[1].messages.at(-1)!.content).toBe(
    '{"error":"There is no tool called find_patient"}',
  )
})
