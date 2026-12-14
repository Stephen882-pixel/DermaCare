import type { ComponentApi } from '@a2ui/web_core'
import { CommonSchemas } from '@a2ui/web_core/v1_0'
import { z } from 'zod'
import { isBinding } from './is-binding.ts'

export const messageDraft = {
  name: 'MessageDraft',
  schema: z.strictObject({
    bookingIds: z
      .array(z.number().int().positive())
      .min(1)
      .max(50)
      .describe('The bookingIds of the patients who get the message, such as [12, 15].'),
    text: CommonSchemas.DynamicString.refine(isBinding, 'Write $/text here.').describe(
      'Always $/text. This data is the message, at most 320 characters.',
    ),
  }),
} satisfies ComponentApi
