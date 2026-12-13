import type { AppointmentDto, SlotDto, SlotSearchDto } from '@dermacare/shared'
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function useAppointmentsOn(date: string) {
  return useQuery({
    queryKey: ['appointments', date],
    queryFn: () => api<AppointmentDto[]>(`/appointments?from=${date}&to=${date}`),
  })
}

export function useAppointmentsOf(patientId: string) {
  return useQuery({
    queryKey: ['appointments', { patientId }],
    queryFn: () => api<AppointmentDto[]>(`/appointments?patientId=${patientId}`),
  })
}

export type SlotSearch = {
  serviceId: number
  patientId: number
  practitionerId?: number
  ignoredAppointmentId?: number
  from: string
  to: string
  after?: string
  before?: string
}

export function useSlots(search: SlotSearch, path = '/slots') {
  const entries = Object.entries(search).filter(([, value]) => value !== undefined)
  const params = new URLSearchParams(entries.map(([name, value]) => [name, String(value)]))

  return useQuery({
    queryKey: ['slots', path, params.toString()],
    queryFn: () => api<SlotDto[]>(`${path}?${params}`),
  })
}

export function useSlotSearch(id: number) {
  return useQuery({
    queryKey: ['slots', 'search', id],
    queryFn: () => api<SlotSearchDto>(`/slots/searches/${id}`),
  })
}

export async function refreshBookings(queryClient: QueryClient) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['appointments'] }),
    queryClient.invalidateQueries({ queryKey: ['slots'] }),
    queryClient.invalidateQueries({ queryKey: ['bills'] }),
    queryClient.invalidateQueries({ queryKey: ['overview'] }),
  ])
}

export type BookingAction = 'check-in' | 'call-in' | 'finish' | 'missed' | 'cancel'

export function useBookingAction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: BookingAction }) =>
      api<AppointmentDto>(`/appointments/${id}/${action}`, { method: 'POST' }),
    onSettled: () => refreshBookings(queryClient),
  })
}

export function useMoveBooking(id: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ startsAt, practitioner }: SlotDto) =>
      api<AppointmentDto>(`/appointments/${id}`, {
        method: 'PATCH',
        body: { startsAt, practitionerId: practitioner.id },
      }),
    onSettled: () => refreshBookings(queryClient),
  })
}

type NewBooking = {
  patientId: number
  serviceId: number
  practitionerId: number
  startsAt: string
  onlyWithPractitioner: boolean
}

export function useBook() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: NewBooking) =>
      api<AppointmentDto>('/appointments', { method: 'POST', body }),
    onSettled: () => refreshBookings(queryClient),
  })
}

type WalkIn = { patientId: number; serviceId: number; practitionerId?: number }

export function useAddWalkIn() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: WalkIn) => api<AppointmentDto>('/waiting-room', { method: 'POST', body }),
    onSettled: () => refreshBookings(queryClient),
  })
}
