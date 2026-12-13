import type { ChangeArea } from '@dermacare/shared'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { watchChanges } from './watch-changes.ts'

const collectMs = 150

const affectedQueries: Record<ChangeArea, string[]> = {
  appointment: ['appointments', 'slots', 'bills', 'overview'],
  bill: ['bills', 'appointments', 'overview'],
  course: ['appointments', 'slots', 'course-plans'],
  message: [],
  patient: ['patients', 'appointments', 'bills'],
  plan: ['plans', 'practitioners', 'slots'],
}

export function useLiveChanges() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const connection = new AbortController()
    const collected = new Set<string>()
    let timer: ReturnType<typeof setTimeout> | undefined

    function reloadCollected() {
      timer = undefined
      for (const name of collected) queryClient.invalidateQueries({ queryKey: [name] })
      collected.clear()
    }

    watchChanges(connection.signal, {
      onChange: (area) => {
        affectedQueries[area].forEach((name) => collected.add(name))
        timer ??= setTimeout(reloadCollected, collectMs)
      },
      onReconnect: () => queryClient.invalidateQueries(),
    })

    return () => {
      connection.abort()
      clearTimeout(timer)
    }
  }, [queryClient])
}
