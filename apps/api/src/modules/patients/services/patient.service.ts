import createError from 'http-errors'
import type { CreatePatientDto } from '../dtos/create-patient.dto.ts'
import { toPatientDto, toPatientSummaryDto } from '../dtos/patient.dto.ts'
import type { UpdatePatientDto } from '../dtos/update-patient.dto.ts'
import * as patientRepository from '../repositories/patient.repository.ts'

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
  return toPatientDto(await patientRepository.createPatient(data))
}

export async function updatePatient(id: number, changes: UpdatePatientDto) {
  const patient = await findPatient(id)
  return toPatientDto(await patient.update(changes))
}
