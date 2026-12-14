import type { SlotSearchDto } from '@dermacare/shared'
import createError from 'http-errors'
import { getPatient } from '../../patients/index.ts'
import { getService } from '../../practitioners/index.ts'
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

export async function getSlotSearch(searchId: number): Promise<SlotSearchDto> {
  const { search, slots } = await repeatSlotSearch(searchId)
  const service = await getService(search.serviceId)
  const patient = search.patientId ? await getPatient(search.patientId) : null
  return {
    service: { id: service.id, name: service.name },
    patient: patient && { id: patient.id, name: patient.name },
    isMove: search.ignoredAppointmentId !== undefined,
    slots,
  }
}
