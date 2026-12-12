import type { Payer } from '../../patients/index.ts'
import type { BillItem } from '../models/bill-item.model.ts'
import type { Bill } from '../models/bill.model.ts'
import type { Payment, PaymentMethod } from '../models/payment.model.ts'
import { getInsuranceShare } from '../services/insurance.ts'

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
  payer: Payer
  items: BillItemDto[]
  payments: PaymentDto[]
  total: number
  insurancePays: number
  patientPays: number
  paid: number
  left: number
}

function toBillItemDto({ id, service, price }: BillItem, payer: Payer): BillItemDto {
  return {
    id,
    service: { id: service.id, name: service.name },
    price,
    insurancePays: service.isInsured ? getInsuranceShare(payer, price) : 0,
  }
}

function toPaymentDto({ id, method, amount, reference, createdAt }: Payment): PaymentDto {
  return { id, method, amount, reference, paidAt: createdAt.toISOString() }
}

export function toBillDto(bill: Bill): BillDto {
  const { id, appointmentId, createdAt, patient, payer } = bill
  const items = bill.items.map((item) => toBillItemDto(item, payer))
  const total = items.reduce((sum, item) => sum + item.price, 0)
  const insurancePays = items.reduce((sum, item) => sum + item.insurancePays, 0)
  const patientPays = total - insurancePays
  const paid = bill.payments.reduce((sum, payment) => sum + payment.amount, 0)

  return {
    id,
    appointmentId,
    createdAt: createdAt.toISOString(),
    patient: { id: patient.id, name: patient.name, phone: patient.phone },
    payer,
    items,
    payments: bill.payments.map(toPaymentDto),
    total,
    insurancePays,
    patientPays,
    paid,
    left: patientPays - paid,
  }
}
