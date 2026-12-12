import { Router } from 'express'
import {
  approvePlan,
  cancelPlan,
  editChange,
  findChangeSlots,
  getPlan,
  undoPlan,
} from '../controllers/plan.controller.ts'

export const planRoutes = Router()

planRoutes.get('/:id', getPlan)
planRoutes.get('/:id/changes/:changeId/slots', findChangeSlots)
planRoutes.patch('/:id/changes/:changeId', editChange)
planRoutes.post('/:id/approve', approvePlan)
planRoutes.post('/:id/cancel', cancelPlan)
planRoutes.post('/:id/undo', undoPlan)
