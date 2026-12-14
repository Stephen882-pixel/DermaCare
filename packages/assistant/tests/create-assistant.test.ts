import { Catalog, type ComponentApi } from '@a2ui/web_core'
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { z as z3 } from 'zod/v3'
import {
  createAssistant,
  defineAction,
  defineCardData,
  defineTool,
  findOpenCard,
  type Answer,
  type Connector,
  type Store,
} from '../src/index.ts'
import { answerWith, fakeDeepSeek, seenRequests } from '../testing/fake-deepseek.ts'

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

let modelMessages: object[]
let answers: Answer[]

const store: Store = {
  addQuestion: async (_userId, _conversationId, { written }) => {
    modelMessages.push({ role: 'user', content: written })
    return [...modelMessages]
  },
  addAnswer: async (_conversationId, answer) => {
    modelMessages.push({ role: 'assistant', content: answer.written })
    answers.push(answer)
  },
  addToolRound: async (_conversationId, request, results) => {
    modelMessages.push(request, ...results)
  },
}
const model = { apiKey: 'a-key', baseURL: 'http://localhost:5998', model: 'a-model' }

const assistant = createAssistant({ connector: library, store, model })
const findBook = { calls: [{ name: 'find_book', input: { title: 'Dune' } }] }
const card = (root: string) => `<a2ui>\nsurface("b")\nroot = ${root}\n</a2ui>`

function ask(text: string) {
  const question = assistant.readMessage({ text })
  return Array.fromAsync(assistant.answer(1, 1, question, new AbortController().signal))
}

beforeAll(() => new Promise<void>((resolve) => fakeDeepSeek.listen(5998, resolve)))
beforeEach(() => {
  seenRequests.length = 0
  modelMessages = []
  answers = []
})
afterAll(() => {
  fakeDeepSeek.close()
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

  expect(answers[0].a2ui).toMatchObject([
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
  expect(answers[0]).toMatchObject({ text: 'Here.\n\n/books/7', a2ui: [] })
})

test('it closes the cards that this app names', async () => {
  answerWith(findBook, { pieces: [card('LendForm(7)')] })
  await ask('Lend it')
  const shown = { a2ui: answers[0].a2ui, closesCards: false }
  const used = { a2ui: [], closesCards: true }

  expect(findOpenCard([shown], library.cards.usedOnce)).toBe(shown)
  expect(findOpenCard([shown, used], library.cards.usedOnce)).toBeUndefined()
  expect(findOpenCard([shown], [])).toBeUndefined()
})

test('it reads the forms of that app, and leaves out everything else', () => {
  const read = (data: object) =>
    assistant.readMessage({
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
    assistant.readAction({ version: '1.0', action: { name, context } })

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

test('the app can do something around every tool, such as writing a log', async () => {
  const log: string[] = []
  const watched = createAssistant({
    connector: {
      ...library,
      aroundTools: (work) => {
        log.push('by the assistant')
        return work()
      },
    },
    store,
    model,
  })
  answerWith(findBook, { pieces: ['It is in.'] })
  const { signal } = new AbortController()
  await Array.fromAsync(watched.answer(1, 1, watched.readMessage({ text: 'Dune?' }), signal))

  expect(log).toEqual(['by the assistant'])
})

test('says so when the key is missing, without calling DeepSeek', async () => {
  const withoutKey = createAssistant({
    connector: library,
    store,
    model: { ...model, apiKey: undefined },
  })
  const { signal } = new AbortController()
  const answer = withoutKey.answer(1, 1, withoutKey.readMessage({ text: 'Dune?' }), signal)

  await expect(Array.fromAsync(answer)).rejects.toThrow('DEEPSEEK_API_KEY is missing')
  expect(seenRequests).toEqual([])
})
