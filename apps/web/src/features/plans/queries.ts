import type { AbsenceReason, PlanDto } from '@dermacare/shared'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function usePlan(id: string) {
  return useQuery({ queryKey: ['plans', id], queryFn: () => api<PlanDto>(`/plans/${id}`) })
}

type NewAbsence = { practitionerId: number; from: string; to: string; reason: AbsenceReason }

export function usePlanAbsence() {
  return useMutation({
    mutationFn: ({ practitionerId, ...body }: NewAbsence) =>
      api<PlanDto>(`/practitioners/${practitionerId}/absences`, { method: 'POST', body }),
  })
}
