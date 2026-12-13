import createError from 'http-errors'
import type { FindSlotsDto } from '../dtos/find-slots.dto.ts'
import * as slotSearchRepository from '../repositories/slot-search.repository.ts'
import { findSlots } from './slot.service.ts'

export async function saveSlotSearch(search: FindSlotsDto) {
  const { id } = await slotSearchRepository.createSlotSearch(search)
  return id
}

export async function repeatSlotSearch(id: number) {
  const saved = await slotSearchRepository.findSlotSearchById(id)
  if (!saved) throw createError(404, 'Search not found')
  return { search: saved.search, slots: await findSlots(saved.search) }
}
