import { toPractitionerDto } from '../dtos/practitioner.dto.ts'
import { findAllPractitioners } from '../repositories/practitioner.repository.ts'

export async function listPractitioners() {
  const practitioners = await findAllPractitioners()
  return practitioners.map(toPractitionerDto)
}
