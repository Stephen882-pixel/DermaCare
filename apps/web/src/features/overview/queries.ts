import type { OverviewDto } from '@dermacare/shared'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function useOverview(from: string, to: string) {
  return useQuery({
    queryKey: ['overview', { from, to }],
    queryFn: () => api<OverviewDto>(`/overview?from=${from}&to=${to}`),
  })
}
