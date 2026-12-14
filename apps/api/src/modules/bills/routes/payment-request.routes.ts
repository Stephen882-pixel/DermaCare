import { Router } from 'express'
import { getPaymentRequest, sendPaymentRequest } from '../controllers/payment-request.controller.ts'

export const paymentRequestRoutes = Router()

paymentRequestRoutes.get('/:id', getPaymentRequest)
paymentRequestRoutes.post('/:id/send', sendPaymentRequest)
