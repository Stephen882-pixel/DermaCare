import { Router } from 'express'
import {
  addFamilyMember,
  getPatient,
  registerPatient,
  removeFamilyMember,
  searchPatients,
  updatePatient,
} from '../controllers/patient.controller.ts'

export const patientRoutes = Router()

patientRoutes.get('/', searchPatients)
patientRoutes.post('/', registerPatient)
patientRoutes.get('/:id', getPatient)
patientRoutes.patch('/:id', updatePatient)
patientRoutes.post('/:id/family', addFamilyMember)
patientRoutes.delete('/:id/family/:relativeId', removeFamilyMember)
