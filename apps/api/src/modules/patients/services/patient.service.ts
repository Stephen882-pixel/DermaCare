import type { Relationship } from '@dermacare/shared'
import createError from 'http-errors'
import { sequelize } from '../../../database/sequelize.ts'
import { recordActivity } from '../../activity/index.ts'
import type { AddFamilyMemberDto } from '../dtos/add-family-member.dto.ts'
import type { CreatePatientDto } from '../dtos/create-patient.dto.ts'
import { toPatientDto, toPatientSummaryDto } from '../dtos/patient.dto.ts'
import type { UpdatePatientDto } from '../dtos/update-patient.dto.ts'
import { deleteFamilyLinks, saveFamilyLinks } from '../repositories/family-link.repository.ts'
import * as patientRepository from '../repositories/patient.repository.ts'

const inverse: Record<Relationship, Relationship> = {
  parent: 'child',
  child: 'parent',
  spouse: 'spouse',
  sibling: 'sibling',
  other: 'other',
}

async function findPatient(id: number) {
  const patient = await patientRepository.findPatientById(id)
  if (!patient) throw createError(404, 'Patient not found')
  return patient
}

export async function searchPatients(search: string) {
  const patients = await patientRepository.searchPatients(search)
  return patients.map(toPatientSummaryDto)
}

export async function getPatient(id: number) {
  return toPatientDto(await findPatient(id))
}

export async function registerPatient(userId: number, data: CreatePatientDto) {
  const patientId = await sequelize.transaction(async (transaction) => {
    const { id } = await patientRepository.createPatient(data, transaction)
    await recordActivity(userId, 'patient.registered', { patientId: id }, transaction)
    return id
  })
  return getPatient(patientId)
}

export async function updatePatient(userId: number, id: number, changes: UpdatePatientDto) {
  const patient = await findPatient(id)

  await sequelize.transaction(async (transaction) => {
    await patient.update(changes, { transaction })
    const details = { patientId: id, fields: Object.keys(changes) }
    await recordActivity(userId, 'patient.updated', details, transaction)
  })
  return toPatientDto(patient)
}

export async function addFamilyMember(
  userId: number,
  patientId: number,
  { relativeId, relationship }: AddFamilyMemberDto,
) {
  if (patientId === relativeId) {
    throw createError(400, 'A patient cannot be their own family member')
  }
  await findPatient(patientId)
  await findPatient(relativeId)

  const links = [
    { patientId, relativeId, relationship },
    { patientId: relativeId, relativeId: patientId, relationship: inverse[relationship] },
  ]
  await sequelize.transaction(async (transaction) => {
    await saveFamilyLinks(links, transaction)
    await recordActivity(userId, 'patient.family_linked', links[0], transaction)
  })
  return getPatient(patientId)
}

export async function removeFamilyMember(userId: number, patientId: number, relativeId: number) {
  await sequelize.transaction(async (transaction) => {
    const count = await deleteFamilyLinks(patientId, relativeId, transaction)
    if (count === 0) throw createError(404, 'These patients are not linked')

    const details = { patientId, relativeId }
    await recordActivity(userId, 'patient.family_unlinked', details, transaction)
  })
  return getPatient(patientId)
}
