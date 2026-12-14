import type { Payer } from './patient.ts'

export const paymentMethods = ['cash', 'card', 'mpesa'] as const
export type PaymentMethod = (typeof paymentMethods)[number]

export type BillItemDto = {
  id: number
  service: { id: number; name: string }
  price: number
  insurancePays: number
}

export type PaymentDto = {
  id: number
  method: PaymentMethod
  amount: number
  reference: string | null
  paidAt: string
}

export type BillDto = {
  id: number
  appointmentId: number
  createdAt: string
  patient: { id: number; name: string; phone: string }
  visit: {
    startsAt: string
    practitioner: { id: number; name: string }
    service: { id: number; name: string }
  }
  payer: Payer
  items: BillItemDto[]
  payments: PaymentDto[]
  total: number
  insurancePays: number
  patientPays: number
  paid: number
  left: number
}

export type PaymentRequestDto = {
  id: number
  billId: number
  patient: { id: number; name: string; phone: string }
  amount: number
  left: number
  status: 'open' | 'paid' | 'outdated'
  reference: string | null
}

export function formatAmount(shillings: number) {
  return shillings.toLocaleString('en-KE')
}

export function formatMoney(shillings: number) {
  return `KES ${formatAmount(shillings)}`
}
