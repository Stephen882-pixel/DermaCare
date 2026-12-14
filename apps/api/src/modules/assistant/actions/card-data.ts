import { defineCardData } from '@dermacare/assistant'
import { payers } from '@dermacare/shared'
import { z } from 'zod'

const typed = z.string().trim().min(1).max(2000)
const optional = typed.optional().catch(undefined)

const patient = defineCardData({
  input: z.object({
    name: optional,
    phone: optional,
    dateOfBirth: optional,
    payer: z.enum(payers).optional().catch(undefined),
    notes: optional,
  }),
  describe: (form) => `The open PatientForm has: ${JSON.stringify(form)}`,
})

const text = defineCardData({
  input: typed,
  describe: (message) =>
    `I changed the open MessageDraft myself, or left it as it was. It now says: ${JSON.stringify(message)}. A new text has to keep everything it asks for.`,
})

export const cardData = { patient, text }
