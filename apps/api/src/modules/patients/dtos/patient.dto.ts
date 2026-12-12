import type { Patient, Payer } from '../models/patient.model.ts'

export type PatientSummaryDto = {
  id: number
  name: string
  phone: string
}

export type PatientDto = PatientSummaryDto & {
  dateOfBirth: string
  payer: Payer
  notes: string
}

export function toPatientSummaryDto({ id, name, phone }: Patient): PatientSummaryDto {
  return { id, name, phone }
}

export function toPatientDto(patient: Patient): PatientDto {
  const { dateOfBirth, payer, notes } = patient
  return { ...toPatientSummaryDto(patient), dateOfBirth, payer, notes }
}
