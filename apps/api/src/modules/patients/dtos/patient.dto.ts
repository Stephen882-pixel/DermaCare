import type { FamilyLink, Relationship } from '../models/family-link.model.ts'
import type { Patient, Payer } from '../models/patient.model.ts'

export type FamilyMemberDto = {
  id: number
  name: string
  relationship: Relationship
}

export type PatientSummaryDto = {
  id: number
  name: string
  phone: string
  family: FamilyMemberDto[]
}

export type PatientDto = PatientSummaryDto & {
  dateOfBirth: string
  payer: Payer
  notes: string
}

function toFamilyMemberDto({ relative, relationship }: FamilyLink): FamilyMemberDto {
  return { id: relative.id, name: relative.name, relationship }
}

export function toPatientSummaryDto({ id, name, phone, familyLinks }: Patient): PatientSummaryDto {
  return { id, name, phone, family: familyLinks.map(toFamilyMemberDto) }
}

export function toPatientDto(patient: Patient): PatientDto {
  const { dateOfBirth, payer, notes } = patient
  return { ...toPatientSummaryDto(patient), dateOfBirth, payer, notes }
}
