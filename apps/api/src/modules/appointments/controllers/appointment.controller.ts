import type { RequestHandler } from 'express'
import { createAppointmentDto } from '../dtos/create-appointment.dto.ts'
import { listAppointmentsDto } from '../dtos/list-appointments.dto.ts'
import * as appointmentService from '../services/appointment.service.ts'

export const listAppointments: RequestHandler = async (req, res) => {
  res.json(await appointmentService.listAppointments(listAppointmentsDto.parse(req.query)))
}

export const bookAppointment: RequestHandler = async (req, res) => {
  const appointment = await appointmentService.bookAppointment(createAppointmentDto.parse(req.body))
  res.status(201).json(appointment)
}
