import type { ErrorDto } from '@dermacare/shared'
import { getSession, setSession } from './session.ts'

export class ApiError extends Error {
  status: number | undefined
  fields: Record<string, string[]>

  constructor({ error, fields = {} }: ErrorDto, status?: number) {
    super(error)
    this.status = status
    this.fields = fields
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: object
  signal?: AbortSignal
}

export async function request(path: string, { method = 'GET', body, signal }: Options = {}) {
  const token = getSession()?.token
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
    signal,
  }).catch(() => null)

  if (response?.ok) return response

  if (token && response?.status === 401) setSession(null)
  const problem: ErrorDto | null = await response?.json().catch(() => null)
  throw new ApiError(
    problem ?? { error: 'The server cannot be reached. Try again in a moment.' },
    response?.status,
  )
}

export async function api<Result>(path: string, options?: Options): Promise<Result> {
  const response = await request(path, options)
  return response.json()
}
