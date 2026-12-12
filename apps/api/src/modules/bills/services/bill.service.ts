import createError from 'http-errors'
import { UniqueConstraintError, type Transaction } from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { recordActivity } from '../../activity/index.ts'
import { getAppointment, listAppointments } from '../../appointments/index.ts'
import { getPatient } from '../../patients/index.ts'
import { getService } from '../../practitioners/index.ts'
import { toBillDto } from '../dtos/bill.dto.ts'
import type { ListBillsDto } from '../dtos/list-bills.dto.ts'
import * as billRepository from '../repositories/bill.repository.ts'

export async function listBills(filter: ListBillsDto) {
  const bills = await billRepository.findBills(filter)
  return bills.map(toBillDto)
}

export async function getBill(id: number) {
  const bill = await billRepository.findBillById(id)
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

async function changeBill(id: number, change: (transaction: Transaction) => Promise<void>) {
  await sequelize.transaction(async (transaction) => {
    const bill = await billRepository.lockBill(id, transaction)
    if (!bill) throw createError(404, 'Bill not found')
    await change(transaction)
  })
  return getBill(id)
}

export async function addBillItem(userId: number, billId: number, serviceId: number) {
  const { price } = await getService(serviceId)

  return changeBill(billId, async (transaction) => {
    await billRepository.createBillItem({ billId, serviceId, price }, transaction)
    const details = { billId, serviceId, price }
    await recordActivity(userId, 'bill.item_added', details, transaction)
  })
}

export function removeBillItem(userId: number, billId: number, itemId: number) {
  return changeBill(billId, async (transaction) => {
    const items = await billRepository.findBillItems(billId, transaction)
    const item = items.find(({ id }) => id === itemId)
    if (!item) throw createError(404, 'This item is not on the bill')
    if (items.length === 1) throw createError(409, 'A bill needs at least one item')

    await item.destroy({ transaction })
    const details = { billId, serviceId: item.serviceId, price: item.price }
    await recordActivity(userId, 'bill.item_removed', details, transaction)
  })
}
