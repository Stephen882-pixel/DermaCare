import { Router } from 'express'
import {
  addBillItem,
  createBill,
  getBill,
  listBills,
  listUnbilledVisits,
  removeBillItem,
  takePayment,
} from '../controllers/bill.controller.ts'

export const billRoutes = Router()

billRoutes.get('/', listBills)
billRoutes.post('/', createBill)
billRoutes.get('/unbilled', listUnbilledVisits)
billRoutes.get('/:id', getBill)
billRoutes.post('/:id/items', addBillItem)
billRoutes.delete('/:id/items/:itemId', removeBillItem)
billRoutes.post('/:id/payments', takePayment)
