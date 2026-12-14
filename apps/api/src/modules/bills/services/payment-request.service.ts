import { formatMoney, type BillDto, type PaymentRequestDto } from '@dermacare/shared'
import createError from 'http-errors'
import type { Transaction } from 'sequelize'
import { recordActivity } from '../../activity/index.ts'
import type { PaymentRequest } from '../models/payment-request.model.ts'
import * as requestRepository from '../repositories/payment-request.repository.ts'
import { addPayment, changeBill, getBill } from './bill.service.ts'

async function findRequest(id: number, transaction?: Transaction) {
  const request = await requestRepository.findPaymentRequest(id, transaction)
  if (!request) throw createError(404, 'Payment request not found')
  return request
}

async function findStatus(
  { id, billId, amount, paymentId }: PaymentRequest,
  { left }: BillDto,
  transaction?: Transaction,
): Promise<PaymentRequestDto['status']> {
  if (paymentId) return 'paid'
  const newestId = await requestRepository.findNewestId(billId, transaction)
  return id === newestId && amount <= left ? 'open' : 'outdated'
}

export async function getPaymentRequest(id: number): Promise<PaymentRequestDto> {
  const request = await findRequest(id)
  const bill = await getBill(request.billId)
  const payment = bill.payments.find((paid) => paid.id === request.paymentId)
  return {
    id,
    billId: bill.id,
    patient: bill.patient,
    amount: request.amount,
    left: bill.left,
    status: await findStatus(request, bill),
    reference: payment?.reference ?? null,
  }
}

export async function preparePaymentRequest(userId: number, billId: number, wanted?: number) {
  let requestId = 0
  await changeBill(userId, billId, async ({ left }, transaction) => {
    const amount = wanted ?? left
    if (amount > left) throw createError(409, `Only ${formatMoney(left)} is left to pay`)

    const { id } = await requestRepository.createPaymentRequest({ billId, amount }, transaction)
    const details = { paymentRequestId: id, billId, amount }
    await recordActivity(userId, 'bill.payment_prepared', details, transaction)
    requestId = id
  })
  return getPaymentRequest(requestId)
}

// The bill is locked, so a request is sent once, also when the button is pressed twice.
export async function sendPaymentRequest(userId: number, id: number) {
  const { billId } = await findRequest(id)
  await changeBill(userId, billId, async (bill, transaction) => {
    const request = await findRequest(id, transaction)
    const status = await findStatus(request, bill, transaction)
    if (status !== 'open') throw createError(409, `This payment request is ${status}`)

    const payment = { method: 'mpesa' as const, amount: request.amount }
    const paymentId = await addPayment(userId, bill, payment, transaction)
    await request.update({ paymentId }, { transaction })
  })
  return getPaymentRequest(id)
}
