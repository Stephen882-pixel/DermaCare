import type { BillDto, BillItemDto, Payer, PaymentDto } from '@dermacare/shared'
import type { BillItem } from '../models/bill-item.model.ts'
import type { Bill } from '../models/bill.model.ts'
import type { Payment } from '../models/payment.model.ts'
import { getInsuranceShare } from '../services/insurance.ts'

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
  const { startsAt, practitioner, service } = bill.appointment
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
    visit: {
      startsAt: startsAt.toISOString(),
      practitioner: { id: practitioner.id, name: practitioner.name },
      service: { id: service.id, name: service.name },
    },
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
