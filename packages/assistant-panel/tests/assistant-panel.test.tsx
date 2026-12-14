import type { AgentToRendererMessage } from '@a2ui/web_core/v1_0'
import type { ChatMessageDto } from '@dermacare/assistant/types'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { AssistantPanel, type AssistantApp } from '../src/index.ts'

let saved: ChatMessageDto[]
let sent: { path: string; body?: object }[]
let stream: string

const library: AssistantApp = {
  request: async (path, { body } = {}) => {
    if (path === '/conversations') return Response.json([{ id: 1 }])
    if (path === '/conversations/1/messages') return Response.json(saved)
    sent.push({ path, body })
    return new Response(stream)
  },
  Greeting: () => 'Welcome to the library.',
  introduction: 'I can find and lend books.',
  suggestions: ['Is Dune in?'],
  hint: 'Be quiet, please.',
  placeholder: 'Ask the library',
  links: [{ path: '/books/', label: 'Open the book' }],
  Link: ({ to, className, children }) => (
    <a href={`#${to}`} className={className}>
      {children}
    </a>
  ),
  queriesToRefresh: ['books'],
  Cards: ({ messages, state }) => `${messages.length} card of the library, ${state}`,
}

const openLibrary = (app = library) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AssistantPanel app={app} />
    </QueryClientProvider>,
  )
const answer = (text: string, a2ui: AgentToRendererMessage[] = []): ChatMessageDto => ({
  id: 1,
  role: 'assistant',
  text,
  a2ui,
  isOpen: true,
  createdAt: '2026-12-14T07:00:00.000Z',
})

beforeEach(() => {
  saved = []
  sent = []
  stream = 'data: {"type":"done"}\n\n'
})
afterEach(cleanup)

test('welcomes the user in the words of the app, and asks through the app', async () => {
  openLibrary()

  expect(await screen.findByText('Welcome to the library.')).toBeDefined()
  expect(screen.getByText('I can find and lend books.')).toBeDefined()
  expect(screen.getByLabelText('Be quiet, please.').getAttribute('placeholder')).toBe(
    'Ask the library',
  )
  await userEvent.click(screen.getByRole('button', { name: 'Is Dune in?' }))
  expect(sent).toMatchObject([{ path: '/chat/1/messages', body: { text: 'Is Dune in?' } }])
})

test('draws the cards and links of the app, and no others', async () => {
  const card = { version: '1.0', deleteSurface: { surfaceId: 'x' } } as AgentToRendererMessage
  saved = [answer('It is in. See /books/7 or /plans/12.', [card])]
  openLibrary()

  const link = await screen.findByRole('link', { name: 'Open the book' })
  expect(link.getAttribute('href')).toBe('#/books/7')
  expect(screen.getAllByRole('link')).toHaveLength(1)
  expect(screen.getByText(/or \/plans\/12\./)).toBeDefined()
  expect(screen.getByText('1 card of the library, open')).toBeDefined()
})

test('works without any links', async () => {
  saved = [answer('See /books/7.')]
  openLibrary({ ...library, links: [] })

  expect(await screen.findByText('See /books/7.')).toBeDefined()
  expect(screen.queryByRole('link')).toBeNull()
})

test('shows what went wrong in the middle of an answer', async () => {
  stream = 'data: {"type":"text","text":"It"}\n\ndata: {"type":"error","error":"Try again."}\n\n'
  openLibrary()
  await userEvent.click(await screen.findByRole('button', { name: 'Is Dune in?' }))

  expect((await screen.findByRole('alert')).textContent).toBe('Try again.')
})
