import type { Transaction } from 'sequelize'
import { PaymentRequest } from '../models/payment-request.model.ts'

export function createPaymentRequest(
  data: { billId: number; amount: number },
  transaction: Transaction,
) {
  return PaymentRequest.create(data, { transaction })
}

export function findPaymentRequest(id: number, transaction?: Transaction) {
  return PaymentRequest.findByPk(id, { transaction })
}

export function findNewestId(billId: number, transaction?: Transaction) {
  return PaymentRequest.max<number, PaymentRequest>('id', { where: { billId }, transaction })
}
