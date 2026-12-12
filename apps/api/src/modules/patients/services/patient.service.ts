import createError from 'http-errors'
import type { AddFamilyMemberDto } from '../dtos/add-family-member.dto.ts'
import type { CreatePatientDto } from '../dtos/create-patient.dto.ts'
import { toPatientDto, toPatientSummaryDto } from '../dtos/patient.dto.ts'
import type { UpdatePatientDto } from '../dtos/update-patient.dto.ts'
import type { Relationship } from '../models/family-link.model.ts'
import { saveFamilyLinks } from '../repositories/family-link.repository.ts'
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

export async function registerPatient(data: CreatePatientDto) {
  const { id } = await patientRepository.createPatient(data)
  return getPatient(id)
}

export async function updatePatient(id: number, changes: UpdatePatientDto) {
  const patient = await findPatient(id)
  return toPatientDto(await patient.update(changes))
}

export async function addFamilyMember(
  patientId: number,
  { relativeId, relationship }: AddFamilyMemberDto,
) {
  if (patientId === relativeId) {
    throw createError(400, 'A patient cannot be their own family member')
  }
  await findPatient(patientId)
  await findPatient(relativeId)

  await saveFamilyLinks([
    { patientId, relativeId, relationship },
    { patientId: relativeId, relativeId: patientId, relationship: inverse[relationship] },
  ])
  return getPatient(patientId)
}
