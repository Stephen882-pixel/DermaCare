import type { PatientSummaryDto } from '@dermacare/shared'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function usePatientSearch(search: string) {
  return useQuery({
    queryKey: ['patients', { search }],
    queryFn: () => api<PatientSummaryDto[]>(`/patients?${new URLSearchParams({ search })}`),
    enabled: search !== '',
    placeholderData: keepPreviousData,
  })
}
