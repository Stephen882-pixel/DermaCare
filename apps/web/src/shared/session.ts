import type { LoginResultDto } from '@dermacare/shared'
import { useSyncExternalStore } from 'react'

const storageKey = 'dermacare.session'
const listeners = new Set<() => void>()

let session: LoginResultDto | null = JSON.parse(localStorage.getItem(storageKey) ?? 'null')

export function getSession() {
  return session
}

export function setSession(newSession: LoginResultDto | null) {
  session = newSession
  if (session) localStorage.setItem(storageKey, JSON.stringify(session))
  else localStorage.removeItem(storageKey)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSession() {
  return useSyncExternalStore(subscribe, getSession)
}
