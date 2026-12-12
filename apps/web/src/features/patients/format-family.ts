import type { FamilyMemberDto, Relationship } from '@dermacare/shared'

export const relationshipLabels: Record<Relationship, string> = {
  parent: 'Parent',
  child: 'Child',
  spouse: 'Spouse',
  sibling: 'Sibling',
  other: 'Relative',
}

export function formatFamily(family: FamilyMemberDto[]) {
  return family
    .map(({ name, relationship }) => `${relationshipLabels[relationship]}: ${name}`)
    .join(', ')
}
