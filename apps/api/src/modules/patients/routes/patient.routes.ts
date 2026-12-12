import { Router } from 'express'
import {
  getPatient,
  registerPatient,
  searchPatients,
  updatePatient,
} from '../controllers/patient.controller.ts'

export const patientRoutes = Router()

patientRoutes.get('/', searchPatients)
patientRoutes.post('/', registerPatient)
patientRoutes.get('/:id', getPatient)
patientRoutes.patch('/:id', updatePatient)
