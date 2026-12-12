import type { CreationAttributes, Transaction } from 'sequelize'
import { BillItem } from '../models/bill-item.model.ts'
import { Bill } from '../models/bill.model.ts'

const details = ['patient', { association: 'items', include: ['service'] }]

export function findBills(filter: { patientId?: number }) {
  return Bill.findAll({
    where: filter,
    include: details,
    order: [
      ['id', 'DESC'],
      ['items', 'id', 'ASC'],
    ],
  })
}

export function findBillById(id: number) {
  return Bill.findByPk(id, { include: details, order: [['items', 'id', 'ASC']] })
}

export async function findBilledAppointmentIds(appointmentIds: number[]) {
  const bills = await Bill.findAll({ where: { appointmentId: appointmentIds } })
  return bills.map((bill) => bill.appointmentId)
}

export function lockBill(id: number, transaction: Transaction) {
  return Bill.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE })
}

export function createBill(data: CreationAttributes<Bill>, transaction: Transaction) {
  return Bill.create(data, { transaction })
}

export function createBillItem(data: CreationAttributes<BillItem>, transaction: Transaction) {
  return BillItem.create(data, { transaction })
}

export function findBillItems(billId: number, transaction: Transaction) {
  return BillItem.findAll({ where: { billId }, transaction })
}
