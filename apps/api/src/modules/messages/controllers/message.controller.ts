import type { RequestHandler } from 'express'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { findRecipientsDto } from '../dtos/find-recipients.dto.ts'
import { listMessagesDto } from '../dtos/list-messages.dto.ts'
import { sendMessageDto, sendToSeveralDto } from '../dtos/send-message.dto.ts'
import * as messageService from '../services/message.service.ts'

export const listMessages: RequestHandler = async (req, res) => {
  res.json(await messageService.listMessages(listMessagesDto.parse(req.query)))
}

export const draftMessage: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await messageService.draftMessage(id))
}

export const sendAppointmentMessage: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  const { text } = sendMessageDto.parse(req.body)
  res.status(201).json(await messageService.sendAppointmentMessage(res.locals.userId, id, text))
}

export const findRecipients: RequestHandler = async (req, res) => {
  const { appointmentIds } = findRecipientsDto.parse(req.query)
  res.json(await messageService.findRecipients(appointmentIds))
}

export const sendToSeveral: RequestHandler = async (req, res) => {
  const data = sendToSeveralDto.parse(req.body)
  res.status(201).json(await messageService.sendToSeveral(res.locals.userId, data))
}
