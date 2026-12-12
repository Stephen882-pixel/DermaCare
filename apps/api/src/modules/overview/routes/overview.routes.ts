import { Router } from 'express'
import { getOverview } from '../controllers/overview.controller.ts'

export const overviewRoutes = Router()

overviewRoutes.get('/', getOverview)
