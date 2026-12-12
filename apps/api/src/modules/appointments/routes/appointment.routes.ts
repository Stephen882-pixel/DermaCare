import { Router } from 'express'
import { bookAppointment, listAppointments } from '../controllers/appointment.controller.ts'

export const appointmentRoutes = Router()

appointmentRoutes.get('/', listAppointments)
appointmentRoutes.post('/', bookAppointment)
