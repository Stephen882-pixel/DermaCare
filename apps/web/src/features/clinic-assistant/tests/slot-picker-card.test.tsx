import { clinicCatalog, type AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatMessageDto, SlotSearchDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const card = {
  version: '1.0',
  createSurface: {
    surfaceId: 'times',
    catalogId: clinicCatalog.id,
    components: [{ id: 'root', component: 'SlotPicker', searchId: 7 }],
  },
} as AgentToRendererMessage

const kamau = { id: 1, name: 'Dr. Njeri Kamau' }
const otieno = { id: 2, name: 'Dr. Samuel Otieno' }
const slot = (startsAt: string, practitioner = kamau) => ({
  startsAt,
  endsAt: startsAt,
  practitioner,
})
const message = (
  id: number,
  role: ChatMessageDto['role'],
  text: string,
  a2ui: AgentToRendererMessage[] = [],
): ChatMessageDto => ({
  id,
  role,
  text,
  a2ui,
  isOpen: a2ui.length > 0,
  createdAt: '2026-12-14T07:00:00.000Z',
})

const chat = () => within(screen.getByRole('log'))

let search: SlotSearchDto
let saved: ChatMessageDto[]
let sent: { path: string; body: object }[]
let answer: () => Response

beforeEach(() => {
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  search = {
    service: { id: 2, name: 'Review' },
    patient: { id: 3, name: 'Wanjiru Njoroge' },
    isMove: false,
    slots: [
      slot('2026-12-17T07:00:00.000Z'),
      slot('2026-12-17T07:00:00.000Z', otieno),
      slot('2026-12-18T11:30:00.000Z'),
    ],
  }
  saved = [message(1, 'user', 'A review for Wanjiru'), message(2, 'assistant', 'When?', [card])]
  sent = []
  answer = () => {
    saved = [
      ...saved.map((message) => ({ ...message, isOpen: false })),
      message(3, 'user', 'Fri 18 Dec, 14:30 with Dr. Njeri Kamau'),
      message(4, 'assistant', 'Booked.'),
    ]
    return new Response('data: {"type":"done"}\n\n')
  }
  vi.stubGlobal('fetch', async (path: string, { body }: RequestInit) => {
    if (path === '/api/conversations') return Response.json([{ id: 1 }])
    if (path === '/api/conversations/1/messages') return Response.json(saved)
    if (path === '/api/slots/searches/7') return Response.json(search)
    if (path.startsWith('/api/chat/')) {
      sent.push({ path, body: JSON.parse(String(body)) })
      return answer()
    }
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.restoreAllMocks()
})

test('a click sends an A2UI action, and the card closes', async () => {
  openApp('/')
  expect(await chat().findByText('Choose a time to book it for Wanjiru Njoroge.')).toBeDefined()
  expect(chat().getByRole('group', { name: 'Dr. Samuel Otieno' })).toBeDefined()

  await userEvent.click(chat().getByRole('button', { name: 'Fri 18 Dec' }))
  expect(chat().queryByRole('button', { name: '10:00' })).toBeNull()
  await userEvent.click(chat().getByRole('button', { name: '14:30' }))

  expect(await chat().findByText('Booked.')).toBeDefined()
  expect(chat().getAllByText('Fri 18 Dec, 14:30 with Dr. Njeri Kamau')).toHaveLength(1)
  expect(sent).toEqual([
    {
      path: '/api/chat/1/actions',
      body: {
        version: '1.0',
        action: expect.objectContaining({
          name: 'choose_time',
          surfaceId: 'times',
          context: { searchId: 7, practitionerId: 1, startsAt: '2026-12-18T11:30:00.000Z' },
        }),
      },
    },
  ])
  expect(chat().queryByRole('button', { name: '14:30' })).toBeNull()
  expect(chat().getByText('Ask again to see the times that are free now.')).toBeDefined()
})

test('a time that was just taken disappears, and another one can be chosen', async () => {
  const error = 'This time is no longer free. Choose another one.'
  answer = () => {
    search.slots.shift()
    return Response.json({ error }, { status: 409 })
  }
  openApp('/')
  const ofKamau = within(await chat().findByRole('group', { name: 'Dr. Njeri Kamau' }))
  await userEvent.click(ofKamau.getByRole('button', { name: '10:00' }))

  expect(await chat().findByText(error)).toBeDefined()
  await vi.waitFor(() =>
    expect(chat().queryByRole('group', { name: 'Dr. Njeri Kamau' })).toBeNull(),
  )
  expect(chat().getByRole('button', { name: '10:00' })).toBeDefined()
})

test('says so when nothing is free any more', async () => {
  search.slots = []
  openApp('/')

  expect(await chat().findByText('Nothing is free any more. Ask for another day.')).toBeDefined()
})

test('does not speak of booking when a booking is moved', async () => {
  search.isMove = true
  openApp('/')

  expect(await chat().findByText('Choose a new time for Wanjiru Njoroge.')).toBeDefined()
})
