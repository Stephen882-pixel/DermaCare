import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './api.ts'

const maxRetries = 2

function isWorthRetrying(error: Error) {
  return !(error instanceof ApiError && error.status && error.status < 500)
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: (count, error) => count < maxRetries && isWorthRetrying(error) },
    },
  })
}
