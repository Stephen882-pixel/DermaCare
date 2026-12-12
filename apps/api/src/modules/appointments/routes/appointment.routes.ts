import { Router } from 'express'
import {
  bookAppointment,
  cancelAppointment,
  listAppointments,
  updateAppointment,
} from '../controllers/appointment.controller.ts'
import { callIn, checkIn, finish, markMissed } from '../controllers/waiting-room.controller.ts'

export const appointmentRoutes = Router()

appointmentRoutes.get('/', listAppointments)
appointmentRoutes.post('/', bookAppointment)
appointmentRoutes.patch('/:id', updateAppointment)
appointmentRoutes.post('/:id/cancel', cancelAppointment)
appointmentRoutes.post('/:id/check-in', checkIn)
appointmentRoutes.post('/:id/call-in', callIn)
appointmentRoutes.post('/:id/finish', finish)
appointmentRoutes.post('/:id/missed', markMissed)
