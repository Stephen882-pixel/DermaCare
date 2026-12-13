import type { RequestHandler } from 'express'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { findSlotsDto } from '../dtos/find-slots.dto.ts'
import * as slotSearchService from '../services/slot-search.service.ts'
import * as slotService from '../services/slot.service.ts'

export const findSlots: RequestHandler = async (req, res) => {
  res.json(await slotService.findSlots(findSlotsDto.parse(req.query)))
}

export const getSlotSearch: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  res.json(await slotSearchService.getSlotSearch(id))
}
