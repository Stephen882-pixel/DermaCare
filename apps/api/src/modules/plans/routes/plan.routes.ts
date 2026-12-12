import { Router } from 'express'
import {
  approvePlan,
  cancelPlan,
  editChange,
  getPlan,
  undoPlan,
} from '../controllers/plan.controller.ts'

export const planRoutes = Router()

planRoutes.get('/:id', getPlan)
planRoutes.patch('/:id/changes/:changeId', editChange)
planRoutes.post('/:id/approve', approvePlan)
planRoutes.post('/:id/cancel', cancelPlan)
planRoutes.post('/:id/undo', undoPlan)
