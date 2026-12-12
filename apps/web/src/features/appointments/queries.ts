import type { AppointmentDto } from '@dermacare/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function useAppointmentsOn(date: string) {
  return useQuery({
    queryKey: ['appointments', date],
    queryFn: () => api<AppointmentDto[]>(`/appointments?from=${date}&to=${date}`),
  })
}

export type BookingAction = 'check-in' | 'call-in' | 'finish' | 'missed' | 'cancel'

export function useBookingAction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: BookingAction }) =>
      api<AppointmentDto>(`/appointments/${id}/${action}`, { method: 'POST' }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['appointments'] }),
  })
}
