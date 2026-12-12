import { Router } from 'express'
import { listPractitioners } from '../controllers/practitioner.controller.ts'

export const practitionerRoutes = Router()

practitionerRoutes.get('/', listPractitioners)
