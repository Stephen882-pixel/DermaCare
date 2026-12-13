import type { FindSlotsDto } from '../dtos/find-slots.dto.ts'
import { SlotSearch } from '../models/slot-search.model.ts'

export function createSlotSearch(search: FindSlotsDto) {
  return SlotSearch.create({ search })
}

export function findSlotSearchById(id: number) {
  return SlotSearch.findByPk(id)
}
