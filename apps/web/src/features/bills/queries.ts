import type { AppointmentDto, BillDto, PaymentMethod, PaymentRequestDto } from '@dermacare/shared'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

function useBills(filter: Record<string, string>) {
  return useQuery({
    queryKey: ['bills', filter],
    queryFn: () => api<BillDto[]>(`/bills?${new URLSearchParams(filter)}`),
  })
}

export const useUnpaidBills = () => useBills({ unpaid: 'true' })
export const useUnpaidBillsOf = (patientId: string) => useBills({ unpaid: 'true', patientId })
export const useBillsOfVisit = (appointmentId: number) =>
  useBills({ appointmentId: String(appointmentId) })

export function useUnbilledVisits() {
  return useQuery({
    queryKey: ['bills', 'unbilled'],
    queryFn: () => api<AppointmentDto[]>('/bills/unbilled'),
  })
}

export function useBill(id: string) {
  return useQuery({ queryKey: ['bills', id], queryFn: () => api<BillDto>(`/bills/${id}`) })
}

export function usePaymentRequest(id: number) {
  return useQuery({
    queryKey: ['bills', 'payment-request', id],
    queryFn: () => api<PaymentRequestDto>(`/payment-requests/${id}`),
  })
}

function useBillMutation<Input>(send: (input: Input) => Promise<BillDto | PaymentRequestDto>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: send,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['bills'] }),
        queryClient.invalidateQueries({ queryKey: ['appointments'] }),
        queryClient.invalidateQueries({ queryKey: ['overview'] }),
      ]),
  })
}

export function useCreateBill() {
  return useBillMutation((appointmentId: number) =>
    api<BillDto>('/bills', { method: 'POST', body: { appointmentId } }),
  )
}

export function useAddBillItem(billId: number) {
  return useBillMutation((serviceId: number) =>
    api<BillDto>(`/bills/${billId}/items`, { method: 'POST', body: { serviceId } }),
  )
}

export function useRemoveBillItem(billId: number) {
  return useBillMutation((itemId: number) =>
    api<BillDto>(`/bills/${billId}/items/${itemId}`, { method: 'DELETE' }),
  )
}

type NewPayment = { method: PaymentMethod; amount: number }

export function useTakePayment(billId: number) {
  return useBillMutation((body: NewPayment) =>
    api<BillDto>(`/bills/${billId}/payments`, { method: 'POST', body }),
  )
}

export function useSendPaymentRequest(id: number) {
  return useBillMutation<void>(() =>
    api<PaymentRequestDto>(`/payment-requests/${id}/send`, { method: 'POST' }),
  )
}
