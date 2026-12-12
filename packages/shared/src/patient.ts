export const payers = ['self', 'sha', 'private'] as const
export type Payer = (typeof payers)[number]

export const relationships = ['parent', 'child', 'spouse', 'sibling', 'other'] as const
export type Relationship = (typeof relationships)[number]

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
