import type { AppointmentDto } from '@dermacare/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function useAppointmentsOn(date: string) {
  return useQuery({
    queryKey: ['appointments', date],
    queryFn: () => api<AppointmentDto[]>(`/appointments?from=${date}&to=${date}`),
  })
}

export function useCallIn() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) =>
      api<AppointmentDto>(`/appointments/${id}/call-in`, { method: 'POST' }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['appointments'] }),
  })
}
