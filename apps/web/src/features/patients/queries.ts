import type { PatientDto, PatientSummaryDto, Relationship } from '@dermacare/shared'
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

function usePatientMutation<Input>(send: (input: Input) => Promise<PatientDto>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: send,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['patients'] }),
  })
}

export function useSavePatient(id?: number) {
  return usePatientMutation((body: object) =>
    id === undefined
      ? api<PatientDto>('/patients', { method: 'POST', body })
      : api<PatientDto>(`/patients/${id}`, { method: 'PATCH', body }),
  )
}

export function useLinkFamily(id: number) {
  return usePatientMutation((body: { relativeId: number; relationship: Relationship }) =>
    api<PatientDto>(`/patients/${id}/family`, { method: 'POST', body }),
  )
}

export function useUnlinkFamily(id: number) {
  return usePatientMutation((relativeId: number) =>
    api<PatientDto>(`/patients/${id}/family/${relativeId}`, { method: 'DELETE' }),
  )
}
