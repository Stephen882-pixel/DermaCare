import { Router } from 'express'
import { findSlots } from '../controllers/slot.controller.ts'

export const slotRoutes = Router()

slotRoutes.get('/', findSlots)
