import { readEvents } from '@dermacare/assistant-panel'
import type { ChangeArea, LiveChangeDto } from '@dermacare/shared'
import { getSession, setSession } from './session.ts'

const firstDelayMs = 1_000
const longestDelayMs = 30_000

type Watcher = { onChange: (area: ChangeArea) => void; onReconnect: () => void }

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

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
        for await (const { area } of readEvents<LiveChangeDto>(response.body)) onChange(area)
      }
    } catch {
      if (signal.aborted) return
    }
    await wait(delay)
    delay = Math.min(delay * 2, longestDelayMs)
  }
}
