import type { BillDto } from '@dermacare/shared'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function useUnpaidBillsOf(patientId: string) {
  return useQuery({
    queryKey: ['bills', { patientId, unpaid: true }],
    queryFn: () => api<BillDto[]>(`/bills?patientId=${patientId}&unpaid=true`),
  })
}
