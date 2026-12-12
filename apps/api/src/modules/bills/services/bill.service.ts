import createError from 'http-errors'
import { UniqueConstraintError, type Transaction } from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { addDays, clinicDay, clinicInstant } from '../../../shared/clinic-time.ts'
import { recordActivity } from '../../activity/index.ts'
import { completeVisit, getAppointment, listAppointments } from '../../appointments/index.ts'
import { getPatient } from '../../patients/index.ts'
import { getService } from '../../practitioners/index.ts'
import { toBillDto, type BillDto } from '../dtos/bill.dto.ts'
import type { ListBillsDto } from '../dtos/list-bills.dto.ts'
import type { TakePaymentDto } from '../dtos/take-payment.dto.ts'
import * as billRepository from '../repositories/bill.repository.ts'
import { mpesa } from './mpesa.ts'

export async function listBills({ patientId, unpaid }: ListBillsDto) {
  const bills = await billRepository.findBills(patientId ? { patientId } : {})
  return bills.map(toBillDto).filter(({ left }) => !unpaid || left > 0)
}

export async function getBill(id: number, transaction?: Transaction) {
  const bill = await billRepository.findBillById(id, transaction)
  if (!bill) throw createError(404, 'Bill not found')
  return toBillDto(bill)
}

export async function listUnbilledVisits() {
  const visits = await listAppointments({ status: 'to_pay' })
  const billedIds = await billRepository.findBilledAppointmentIds(visits.map(({ id }) => id))
  return visits.filter(({ id }) => !billedIds.includes(id))
}

export async function createBill(userId: number, appointmentId: number) {
  const visit = await getAppointment(appointmentId)
  if (visit.status !== 'to_pay') throw createError(409, 'This visit is not ready to be billed')

  const { payer } = await getPatient(visit.patient.id)
  const { price } = await getService(visit.service.id)

  try {
    const billId = await sequelize.transaction(async (transaction) => {
      const { id } = await billRepository.createBill(
        { patientId: visit.patient.id, appointmentId, payer },
        transaction,
      )
      await billRepository.createBillItem(
        { billId: id, serviceId: visit.service.id, price },
        transaction,
      )
      await recordActivity(userId, 'bill.created', { billId: id }, transaction)
      return id
    })
    return getBill(billId)
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw createError(409, 'This visit already has a bill')
    }
    throw error
  }
}

function changeBill(
  userId: number,
  id: number,
  change: (bill: BillDto, transaction: Transaction) => Promise<void>,
) {
  return sequelize.transaction(async (transaction) => {
    await billRepository.lockBill(id, transaction)
    const before = await getBill(id, transaction)
    if (before.left === 0) throw createError(409, 'This bill is already paid')

    await change(before, transaction)

    const after = await getBill(id, transaction)
    if (after.left < 0) throw createError(409, 'The patient has already paid more than that')
    if (after.left === 0) await completeVisit(userId, after.appointmentId, transaction)
    return after
  })
}

export async function addBillItem(userId: number, billId: number, serviceId: number) {
  const { price } = await getService(serviceId)

  return changeBill(userId, billId, async (_bill, transaction) => {
    await billRepository.createBillItem({ billId, serviceId, price }, transaction)
    const details = { billId, serviceId, price }
    await recordActivity(userId, 'bill.item_added', details, transaction)
  })
}

export function removeBillItem(userId: number, billId: number, itemId: number) {
  return changeBill(userId, billId, async ({ items }, transaction) => {
    const item = items.find(({ id }) => id === itemId)
    if (!item) throw createError(404, 'This item is not on the bill')
    if (items.length === 1) throw createError(409, 'A bill needs at least one item')

    await billRepository.deleteBillItem(itemId, transaction)
    const details = { billId, serviceId: item.service.id, price: item.price }
    await recordActivity(userId, 'bill.item_removed', details, transaction)
  })
}

export function takePayment(userId: number, billId: number, { method, amount }: TakePaymentDto) {
  return changeBill(userId, billId, async ({ left, patient }, transaction) => {
    if (amount > left) {
      throw createError(409, `Only KES ${left.toLocaleString('en-KE')} is left to pay`)
    }

    const reference = method === 'mpesa' ? await mpesa.charge(patient.phone, amount) : null
    await billRepository.createPayment({ billId, method, amount, reference }, transaction)
    const details = { billId, method, amount }
    await recordActivity(userId, 'bill.payment_added', details, transaction)
  })
}

export async function listPayments(from: string, to: string) {
  const payments = await billRepository.findPayments(
    clinicInstant(from, '00:00'),
    clinicInstant(addDays(to, 1), '00:00'),
  )
  return payments.map(({ amount, createdAt, bill }) => ({
    amount,
    date: clinicDay(createdAt).date,
    practitionerId: bill.appointment.practitionerId,
  }))
}
