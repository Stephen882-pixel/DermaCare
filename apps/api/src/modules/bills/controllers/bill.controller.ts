import type { RequestHandler } from 'express'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { addBillItemDto, billItemParamsDto } from '../dtos/bill-item.dto.ts'
import { createBillDto } from '../dtos/create-bill.dto.ts'
import { listBillsDto } from '../dtos/list-bills.dto.ts'
import { takePaymentDto } from '../dtos/take-payment.dto.ts'
import * as billService from '../services/bill.service.ts'

export const listBills: RequestHandler = async (req, res) => {
  res.json(await billService.listBills(listBillsDto.parse(req.query)))
}

export const listUnbilledVisits: RequestHandler = async (_req, res) => {
  res.json(await billService.listUnbilledVisits())
}

export const getBill: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await billService.getBill(id))
}

export const createBill: RequestHandler = async (req, res) => {
  const { appointmentId } = createBillDto.parse(req.body)
  res.status(201).json(await billService.createBill(res.locals.userId, appointmentId))
}

export const addBillItem: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  const { serviceId } = addBillItemDto.parse(req.body)
  res.status(201).json(await billService.addBillItem(res.locals.userId, id, serviceId))
}

export const removeBillItem: RequestHandler = async (req, res) => {
  const { id, itemId } = billItemParamsDto.parse(req.params)
  res.json(await billService.removeBillItem(res.locals.userId, id, itemId))
}

export const takePayment: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  const data = takePaymentDto.parse(req.body)
  res.status(201).json(await billService.takePayment(res.locals.userId, id, data))
}
