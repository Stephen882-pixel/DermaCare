import type { FamilyMemberDto, PatientDto, PatientSummaryDto } from '@dermacare/shared'
import type { FamilyLink } from '../models/family-link.model.ts'
import type { Patient } from '../models/patient.model.ts'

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
