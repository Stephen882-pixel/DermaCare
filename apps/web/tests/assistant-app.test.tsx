import type { AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatMessageDto } from '@dermacare/shared'
import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { AssistantPanel, type AssistantApp } from '../src/features/assistant/index.ts'
import { createQueryClient } from '../src/shared/query-client.ts'
import { setSession } from '../src/shared/session.ts'

const library: AssistantApp = {
  introduction: 'I can find and lend books.',
  suggestions: ['Is Dune in?'],
  hint: 'Be quiet, please.',
  placeholder: 'Ask the library',
  links: [{ path: '/books/', label: 'Open the book' }],
  queriesToRefresh: ['books'],
  Cards: ({ messages, state }) => `${messages.length} card of the library, ${state}`,
}

let saved: ChatMessageDto[]
let sent: string[]

const openLibrary = (app = library) =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <AssistantPanel app={app} />
      </MemoryRouter>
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
  setSession({ token: 'a-token', user: { id: 1, name: 'Asha Noor', email: 'a@x.example' } })
  saved = []
  sent = []
  vi.stubGlobal('fetch', async (path: string, { body }: RequestInit) => {
    if (path === '/api/conversations') return Response.json([{ id: 1 }])
    if (path === '/api/conversations/1/messages') return Response.json(saved)
    sent.push(JSON.parse(String(body)).text)
    return new Response('data: {"type":"done"}\n\n')
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
})

test('the chat welcomes the user in the words of another app', async () => {
  openLibrary()

  expect(await screen.findByText('I can find and lend books.')).toBeDefined()
  expect(screen.getByLabelText('Be quiet, please.').getAttribute('placeholder')).toBe(
    'Ask the library',
  )
  expect(screen.queryByText(/patient|medical|DermaCare/i)).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Is Dune in?' }))
  expect(sent).toEqual(['Is Dune in?'])
})

test('it draws the cards and links of that app, and no others', async () => {
  const card = { version: '1.0', deleteSurface: { surfaceId: 'x' } } as AgentToRendererMessage
  saved = [answer('It is in. See /books/7 or /plans/12.', [card])]
  openLibrary()

  const link = await screen.findByRole('link', { name: 'Open the book' })
  expect(link.getAttribute('href')).toBe('/books/7')
  expect(screen.getAllByRole('link')).toHaveLength(1)
  expect(screen.getByText(/or \/plans\/12\./)).toBeDefined()
  expect(screen.getByText('1 card of the library, open')).toBeDefined()
})

test('it works without any links', async () => {
  saved = [answer('See /books/7.')]
  openLibrary({ ...library, links: [] })

  expect(await screen.findByText('See /books/7.')).toBeDefined()
  expect(screen.queryByRole('link')).toBeNull()
})
