import type { RequestHandler } from 'express'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { addWalkInDto } from '../dtos/add-walk-in.dto.ts'
import * as waitingRoomService from '../services/waiting-room.service.ts'

export const listWaitingPatients: RequestHandler = async (_req, res) => {
  res.json(await waitingRoomService.listWaitingPatients())
}

export const addWalkIn: RequestHandler = async (req, res) => {
  const data = addWalkInDto.parse(req.body)
  res.status(201).json(await waitingRoomService.addWalkIn(res.locals.userId, data))
}

export const checkIn: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await waitingRoomService.checkIn(res.locals.userId, id))
}

export const callIn: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await waitingRoomService.callIn(res.locals.userId, id))
}

export const finish: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await waitingRoomService.finish(res.locals.userId, id))
}

export const markMissed: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await waitingRoomService.markMissed(res.locals.userId, id))
}
