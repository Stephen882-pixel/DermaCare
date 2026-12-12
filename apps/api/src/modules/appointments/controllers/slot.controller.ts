import type { RequestHandler } from 'express'
import { findSlotsDto } from '../dtos/find-slots.dto.ts'
import * as slotService from '../services/slot.service.ts'

export const findSlots: RequestHandler = async (req, res) => {
  res.json(await slotService.findSlots(findSlotsDto.parse(req.query)))
}
