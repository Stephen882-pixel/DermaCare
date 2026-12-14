import { payers } from '@dermacare/shared'
import { z } from 'zod'

// A form is often half filled in. A value that makes no sense yet is left out.
const typed = z.string().trim().min(1).max(2000).optional().catch(undefined)

const patientForm = z.object({
  name: typed,
  phone: typed,
  dateOfBirth: typed,
  payer: z.enum(payers).optional().catch(undefined),
  notes: typed,
})

export const sendMessageDto = z.object({
  text: z.string().trim().min(1, 'Write a message').max(2000, 'Keep it under 2,000 characters'),
  a2uiRendererDataModel: z
    .object({
      version: z.literal('1.0'),
      surfaces: z.record(
        z.string(),
        z.object({ patient: patientForm.optional().catch(undefined), text: typed }),
      ),
    })
    .optional(),
})

export type SendMessageDto = z.infer<typeof sendMessageDto>
