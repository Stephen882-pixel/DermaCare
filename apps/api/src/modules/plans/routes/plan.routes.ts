import { Router } from 'express'
import { editChange, getPlan } from '../controllers/plan.controller.ts'

export const planRoutes = Router()

planRoutes.get('/:id', getPlan)
planRoutes.patch('/:id/changes/:changeId', editChange)
