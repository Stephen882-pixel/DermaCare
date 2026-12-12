import { Router } from 'express'
import { streamChanges } from '../controllers/event.controller.ts'

export const eventRoutes = Router()

eventRoutes.get('/', streamChanges)
