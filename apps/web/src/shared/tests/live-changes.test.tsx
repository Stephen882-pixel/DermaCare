import type { ChangeArea } from '@dermacare/shared'
import { cleanup, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { getSession, setSession } from '../session.ts'
import { openApp } from '../../../testing/open-app.tsx'

type Stream = { send: (text: string) => void; close: () => void; signal: AbortSignal }

let streams: Stream[]
let requests: string[]
let answerEvents: (signal: AbortSignal) => Response

function openStream(signal: AbortSignal) {
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      streams.push({
        send: (text) => controller.enqueue(encoder.encode(text)),
        close: () => controller.close(),
        signal,
      })
    },
  })
  return new Response(body)
}

const announce = (area: ChangeArea) => streams.at(-1)!.send(`data: {"area":"${area}"}\n\n`)
const countBookings = () => requests.filter((path) => path.startsWith('/api/appointments')).length
const countPractitioners = () => requests.filter((path) => path === '/api/practitioners').length

async function openToday() {
  openApp('/', { withLiveChanges: true })
  await screen.findByText('did not arrive')
  await vi.waitFor(() => expect(streams).toHaveLength(1))
  expect(countBookings()).toBe(1)
}

beforeEach(() => {
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  streams = []
  requests = []
  answerEvents = openStream
  vi.stubGlobal('fetch', async (path: string, { signal }: RequestInit) => {
    if (path === '/api/events') return answerEvents(signal!)
    requests.push(path)
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
})

test('loads the bookings again when one changes somewhere else', async () => {
  await openToday()
  announce('appointment')

  await vi.waitFor(() => expect(countBookings()).toBe(2))
  expect(countPractitioners()).toBe(1)
})

test('loads once for many changes at the same time', async () => {
  await openToday()
  for (let index = 0; index < 12; index++) announce('appointment')
  announce('plan')

  await vi.waitFor(() => expect(countPractitioners()).toBe(2))
  expect(countBookings()).toBe(2)
})

test('understands a change that arrives in pieces', async () => {
  await openToday()
  streams[0].send(': still here\n\ndata: {"area":"app')
  streams[0].send('ointment"}\n\n')

  await vi.waitFor(() => expect(countBookings()).toBe(2))
})

test('connects again after the connection is lost, and loads what it missed', async () => {
  await openToday()
  streams[0].close()

  await vi.waitFor(() => expect(streams).toHaveLength(2), { timeout: 3000 })
  await vi.waitFor(() => expect(countBookings()).toBe(2))
})

test('closes the connection when leaving', async () => {
  await openToday()
  cleanup()

  expect(streams[0].signal.aborted).toBe(true)
})

test('logs out when the token has expired', async () => {
  answerEvents = () => Response.json({ error: 'Please log in again' }, { status: 401 })
  openApp('/', { withLiveChanges: true })

  await vi.waitFor(() => expect(getSession()).toBeNull())
})
