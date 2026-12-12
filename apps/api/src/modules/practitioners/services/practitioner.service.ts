import createError from 'http-errors'
import type { Transaction } from 'sequelize'
import { toPractitionerDto, toServiceDto } from '../dtos/practitioner.dto.ts'
import * as practitionerRepository from '../repositories/practitioner.repository.ts'
import { findServiceById } from '../repositories/service.repository.ts'

export async function listPractitioners() {
  const practitioners = await practitionerRepository.findAllPractitioners()
  return practitioners.map(toPractitionerDto)
}

export async function getPractitioner(id: number, transaction?: Transaction) {
  const practitioner = await practitionerRepository.findPractitionerById(id, transaction)
  if (!practitioner) throw createError(404, 'Practitioner not found')
  return toPractitionerDto(practitioner)
}

export async function getService(id: number) {
  const service = await findServiceById(id)
  if (!service) throw createError(404, 'Service not found')
  return toServiceDto(service)
}
