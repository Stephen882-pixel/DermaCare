import { Catalog, type ComponentApi } from '@a2ui/web_core'
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { z as z3 } from 'zod/v3'
import { sequelize } from '../src/database/sequelize.ts'
import { defineAction } from '../src/modules/assistant/actions/action.ts'
import { defineCardData } from '../src/modules/assistant/actions/card-data.ts'
import type { Connector } from '../src/modules/assistant/connector.ts'
import { createAssistant } from '../src/modules/assistant/services/chat.service.ts'
import {
  describeAction,
  describeMessage,
} from '../src/modules/assistant/services/describe-question.ts'
import { defineTool } from '../src/modules/assistant/tools/tool.ts'
import {
  listMessages,
  startConversation,
} from '../src/modules/conversations/services/conversation.service.ts'
import { emptyTables } from './empty-tables.ts'
import { answerWith, fakeDeepSeek, seenRequests } from './fake-deepseek.ts'
import { logIn } from './log-in.ts'

// A2UI needs Zod 3. Its types do not match those of the copy inside Zod 4.
const component = (name: string) =>
  ({ name, schema: z3.strictObject({ bookId: z3.number() }) }) as unknown as ComponentApi

const library: Connector = {
  tools: [
    defineTool({
      name: 'find_book',
      description: 'Find a book by its title.',
      working: 'Looking on the shelves',
      input: z.object({ title: z.string() }),
      run: async ({ title }) => ({ bookId: 7, title, isLent: false }),
    }),
  ],
  writeInstructions: async () => 'You are the assistant of a library.',
  cards: {
    catalog: new Catalog('https://library.example/v1', '1.0', [
      component('BookCard'),
      component('LendForm'),
    ]),
    usedOnce: ['LendForm'],
    ids: { bookId: { page: '/books/' } },
    data: {
      reader: defineCardData({
        input: z.string().min(1),
        describe: (reader) => `The form is for ${reader}.`,
      }),
    },
  },
  actions: {
    book_lent: defineAction({
      input: z.object({ bookId: z.int() }),
      describe: async ({ bookId }) => ({ shown: 'Lent it', written: `I lent bookId ${bookId}.` }),
    }),
  },
}

const assistant = createAssistant(library)
const findBook = { calls: [{ name: 'find_book', input: { title: 'Dune' } }] }
const card = (root: string) => `<a2ui>\nsurface("b")\nroot = ${root}\n</a2ui>`
let conversationId: number

function ask(text: string) {
  const question = { shown: text, written: text }
  const { signal } = new AbortController()
  return Array.fromAsync(assistant.answer(1, conversationId, question, signal))
}
const getAnswer = async (usedOnce = library.cards.usedOnce) =>
  (await listMessages(1, conversationId, usedOnce)).at(-1)!

beforeAll(async () => {
  await new Promise<void>((resolve) => fakeDeepSeek.listen(5998, resolve))
  await logIn()
})
beforeEach(async () => {
  await emptyTables()
  seenRequests.length = 0
  conversationId = (await startConversation(1)).id
})
afterAll(async () => {
  fakeDeepSeek.close()
  await sequelize.close()
})

test('the assistant works for another app, with its tools, instructions and links', async () => {
  answerWith(findBook, { pieces: ['It is in.'] })

  expect(await ask('Is Dune in?')).toEqual([
    { type: 'working', text: 'Looking on the shelves' },
    { type: 'text', text: 'It is in.' },
    { type: 'text', text: '\n\n/books/7' },
  ])
  const [first, second] = seenRequests
  expect(first.tools.map((tool) => tool.function.name)).toEqual(['find_book'])
  expect(first.messages[0].content).toMatch(/^You are the assistant of a library\./)
  expect(second.messages.at(-1)!.content).toBe('{"bookId":7,"title":"Dune","isLent":false}')
})

test('it knows the cards of that app, and nothing of the clinic', async () => {
  answerWith(findBook, { pieces: [card('BookCard(7)')] })
  await ask('Show me Dune')

  expect((await getAnswer()).a2ui).toMatchObject([
    { createSurface: { components: [{ component: 'BookCard', bookId: 7 }] } },
  ])
  expect(seenRequests[0].messages[0].content).toContain('BookCard(bookId')
  expect(JSON.stringify(seenRequests)).not.toMatch(/patient|clinic|dermacare/i)
})

test('it checks the ids of that app', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  answerWith(findBook, { pieces: [`Here.${card('BookCard(8)')}`] })
  await ask('Show me Dune')

  expect(seenRequests.at(-1)!.messages.at(-1)!.content).toContain('No tool returned bookId 8')
  expect(await getAnswer()).toMatchObject({ text: 'Here.\n\n/books/7', a2ui: [] })
})

test('it closes the cards that this app names', async () => {
  answerWith(findBook, { pieces: [card('LendForm(7)')] })
  await ask('Lend it')

  expect((await getAnswer()).isOpen).toBe(true)
  expect((await getAnswer([])).isOpen).toBe(false)
})

test('it reads the forms of that app, and leaves out everything else', () => {
  const read = (data: object) =>
    describeMessage(library, {
      text: 'And now?',
      a2uiRendererDataModel: { version: '1.0', surfaces: { form: { ...data } } },
    })

  expect(read({ reader: 'Asha', patient: { name: 'Daniel' } })).toEqual({
    shown: 'And now?',
    written: 'And now?\n\nThe form is for Asha.',
  })
  expect(read({ reader: '' }).written).toBe('And now?')
})

test('it understands the clicks of that app, and every click closes its card', async () => {
  const click = (name: string, context: object) =>
    describeAction(library, { version: '1.0', action: { name, context } })

  expect(await click('book_lent', { bookId: 7 })).toEqual({
    shown: 'Lent it',
    written: 'I lent bookId 7.',
    closesCards: true,
  })
  await expect(click('book_lent', { bookId: 'x' })).rejects.toThrow('expected number')
  await expect(click('choose_time', {})).rejects.toThrow('This action does not exist')
  await expect(click('toString', {})).rejects.toThrow('This action does not exist')
})

test('it cannot use a tool of the clinic there', async () => {
  answerWith({ calls: [{ name: 'find_patient', input: {} }] }, { pieces: ['No.'] })
  await ask('Find Daniel')

  expect(seenRequests[1].messages.at(-1)!.content).toBe(
    '{"error":"There is no tool called find_patient"}',
  )
})
