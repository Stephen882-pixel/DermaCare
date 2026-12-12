import { Router } from 'express'
import { planAbsence } from '../controllers/plan.controller.ts'

export const absenceRoutes = Router()

absenceRoutes.post('/:id/absences', planAbsence)
