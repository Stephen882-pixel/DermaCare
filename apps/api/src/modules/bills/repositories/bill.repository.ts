import { Op, type CreationAttributes, type Transaction } from 'sequelize'
import { BillItem } from '../models/bill-item.model.ts'
import { Bill } from '../models/bill.model.ts'
import { Payment } from '../models/payment.model.ts'

const details = [
  'patient',
  { association: 'appointment', include: ['practitioner', 'service'] },
  { association: 'items', include: ['service'] },
  { association: 'payments' },
]

export function findBills(filter: { patientId?: number; appointmentId?: number }) {
  return Bill.findAll({
    where: filter,
    include: details,
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
      ['items', 'id', 'ASC'],
      ['payments', 'id', 'ASC'],
    ],
  })
}

export function findBillById(id: number, transaction?: Transaction) {
  return Bill.findByPk(id, {
    include: details,
    order: [
      ['items', 'id', 'ASC'],
      ['payments', 'id', 'ASC'],
    ],
    transaction,
  })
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

export function deleteBillItem(id: number, transaction: Transaction) {
  return BillItem.destroy({ where: { id }, transaction })
}

export function createPayment(data: CreationAttributes<Payment>, transaction: Transaction) {
  return Payment.create(data, { transaction })
}

export function findPayments(paidFrom: Date, paidBefore: Date) {
  return Payment.findAll({
    where: { createdAt: { [Op.gte]: paidFrom, [Op.lt]: paidBefore } },
    include: { association: 'bill', include: ['appointment'] },
  })
}
