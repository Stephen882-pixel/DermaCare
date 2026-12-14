import type { RequestHandler } from 'express'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import * as paymentRequestService from '../services/payment-request.service.ts'

export const getPaymentRequest: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await paymentRequestService.getPaymentRequest(id))
}

export const sendPaymentRequest: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await paymentRequestService.sendPaymentRequest(res.locals.userId, id))
}
