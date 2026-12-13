import type { ComponentApi } from '@a2ui/web_core'
import { CommonSchemas } from '@a2ui/web_core/v1_0'
import { z } from 'zod'

const isBinding = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && '@path' in value

export const patientForm = {
  name: 'PatientForm',
  schema: z.strictObject({
    patient: CommonSchemas.DynamicValue.refine(isBinding, 'Write $/patient here.').describe(
      'Always $/patient. This data can have name, phone, dateOfBirth as "YYYY-MM-DD", payer ("self" for no insurance, "sha" or "private") and notes. Leave out what you were not told.',
    ),
  }),
} satisfies ComponentApi
