import { Router } from 'express'
import { draftMessage, sendAppointmentMessage } from '../controllers/message.controller.ts'

export const appointmentMessageRoutes = Router()

appointmentMessageRoutes.get('/:id/message', draftMessage)
appointmentMessageRoutes.post('/:id/message', sendAppointmentMessage)
