import { payers, type PatientDto } from '@dermacare/shared'

const textFields = ['name', 'phone', 'dateOfBirth', 'notes'] as const

// A2UI does not check what the assistant put in the data of a card.
export function readKnownPatient(data: unknown): Partial<PatientDto> {
  const written = Object(data) as Record<string, unknown>
  const texts = textFields.filter((field) => typeof written[field] === 'string')
  return {
    ...Object.fromEntries(texts.map((field) => [field, written[field]])),
    payer: payers.find((payer) => payer === written.payer),
  }
}
