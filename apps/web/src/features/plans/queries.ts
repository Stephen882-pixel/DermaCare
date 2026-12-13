import type { AbsenceReason, PlanDto, SlotDto } from '@dermacare/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'
import { refreshBookings } from '../appointments/queries.ts'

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

function usePlanMutation<Input>(send: (input: Input) => Promise<PlanDto>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: send,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['plans'] }),
        queryClient.invalidateQueries({ queryKey: ['practitioners'] }),
        refreshBookings(queryClient),
      ]),
  })
}

export type PlanAction = 'approve' | 'cancel' | 'undo'

export function usePlanAction(planId: number) {
  return usePlanMutation((action: PlanAction) =>
    api<PlanDto>(`/plans/${planId}/${action}`, { method: 'POST' }),
  )
}

export function useEditChange(planId: number, changeId: number) {
  return usePlanMutation(({ startsAt, practitioner }: SlotDto) =>
    api<PlanDto>(`/plans/${planId}/changes/${changeId}`, {
      method: 'PATCH',
      body: { startsAt, practitionerId: practitioner.id },
    }),
  )
}
