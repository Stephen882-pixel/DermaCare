import type { PractitionerDto } from '@dermacare/shared'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function usePractitioners() {
  return useQuery({
    queryKey: ['practitioners'],
    queryFn: () => api<PractitionerDto[]>('/practitioners'),
  })
}
