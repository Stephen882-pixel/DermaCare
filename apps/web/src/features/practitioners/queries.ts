import type { PractitionerDto } from '@dermacare/shared'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function usePractitioners() {
  return useQuery({
    queryKey: ['practitioners'],
    queryFn: () => api<PractitionerDto[]>('/practitioners'),
  })
}

export function useServices() {
  const { data = [], error } = usePractitioners()
  const offered = data.flatMap(({ services }) => services)
  return { data: [...new Map(offered.map((service) => [service.id, service])).values()], error }
}
