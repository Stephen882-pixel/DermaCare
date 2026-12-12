import type { RequestHandler } from 'express'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { createAppointmentDto } from '../dtos/create-appointment.dto.ts'
import { listAppointmentsDto } from '../dtos/list-appointments.dto.ts'
import { updateAppointmentDto } from '../dtos/update-appointment.dto.ts'
import * as appointmentService from '../services/appointment.service.ts'

export const listAppointments: RequestHandler = async (req, res) => {
  res.json(await appointmentService.listAppointments(listAppointmentsDto.parse(req.query)))
}

export const bookAppointment: RequestHandler = async (req, res) => {
  const data = createAppointmentDto.parse(req.body)
  const appointment = await appointmentService.bookAppointment(res.locals.userId, data)
  res.status(201).json(appointment)
}

export const updateAppointment: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  const changes = updateAppointmentDto.parse(req.body)
  res.json(await appointmentService.updateAppointment(res.locals.userId, id, changes))
}

export const cancelAppointment: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await appointmentService.cancelAppointment(res.locals.userId, id))
}
