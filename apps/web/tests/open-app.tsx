import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import { App } from '../src/app.tsx'
import { createQueryClient } from '../src/shared/query-client.ts'

function keepEventsOpen() {
  const answer = globalThis.fetch
  vi.stubGlobal('fetch', (path: string, options: RequestInit) =>
    path === '/api/events' ? new Promise(() => {}) : answer(path, options),
  )
}

export function openApp(path: string, { withLiveChanges = false } = {}) {
  if (!withLiveChanges) keepEventsOpen()

  return render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
