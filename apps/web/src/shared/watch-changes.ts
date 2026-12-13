import type { ChangeArea, LiveChangeDto } from '@dermacare/shared'
import { getSession, setSession } from './session.ts'

const firstDelayMs = 1_000
const longestDelayMs = 30_000

type Watcher = { onChange: (area: ChangeArea) => void; onReconnect: () => void }

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function readChanges(body: NonNullable<Response['body']>, onChange: Watcher['onChange']) {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader()
  let unread = ''

  for (;;) {
    const { done, value } = await reader.read()
    if (done) return

    const lines = (unread + value).split('\n')
    unread = lines.pop()!
    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const { area }: LiveChangeDto = JSON.parse(line.slice('data: '.length))
      onChange(area)
    }
  }
}

export async function watchChanges(signal: AbortSignal, { onChange, onReconnect }: Watcher) {
  let delay = firstDelayMs
  let wasConnected = false

  while (!signal.aborted) {
    try {
      const headers = { Authorization: `Bearer ${getSession()?.token}` }
      const response = await fetch('/api/events', { method: 'GET', headers, signal })
      if (signal.aborted) return
      if (response.status === 401) return setSession(null)

      if (response.ok && response.body) {
        if (wasConnected) onReconnect()
        wasConnected = true
        delay = firstDelayMs
        await readChanges(response.body, onChange)
      }
    } catch {
      if (signal.aborted) return
    }
    await wait(delay)
    delay = Math.min(delay * 2, longestDelayMs)
  }
}
