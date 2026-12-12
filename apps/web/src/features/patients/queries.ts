import type { PatientDto, PatientSummaryDto } from '@dermacare/shared'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function usePatientSearch(search: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: ['patients', { search }],
    queryFn: () => api<PatientSummaryDto[]>(`/patients?${new URLSearchParams({ search })}`),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function usePatient(id: string) {
  return useQuery({
    queryKey: ['patients', id],
    queryFn: () => api<PatientDto>(`/patients/${id}`),
  })
}

export function useRegisterPatient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: object) => api<PatientDto>('/patients', { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['patients'] }),
  })
}
