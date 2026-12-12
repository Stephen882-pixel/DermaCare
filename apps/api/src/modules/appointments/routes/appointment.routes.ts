import { Router } from 'express'
import {
  bookAppointment,
  cancelAppointment,
  listAppointments,
  updateAppointment,
} from '../controllers/appointment.controller.ts'

export const appointmentRoutes = Router()

appointmentRoutes.get('/', listAppointments)
appointmentRoutes.post('/', bookAppointment)
appointmentRoutes.patch('/:id', updateAppointment)
appointmentRoutes.post('/:id/cancel', cancelAppointment)
