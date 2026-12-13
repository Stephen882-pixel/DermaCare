import { Router } from 'express'
import { findSlots, getSlotSearch } from '../controllers/slot.controller.ts'

export const slotRoutes = Router()

slotRoutes.get('/', findSlots)
slotRoutes.get('/searches/:id', getSlotSearch)
