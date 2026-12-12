import type { AppointmentDto } from '@dermacare/shared'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function useAppointmentsOn(date: string) {
  return useQuery({
    queryKey: ['appointments', date],
    queryFn: () => api<AppointmentDto[]>(`/appointments?from=${date}&to=${date}`),
  })
}
