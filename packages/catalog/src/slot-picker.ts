import type { ComponentApi } from '@a2ui/web_core'
import { z } from 'zod'

export const slotPicker = {
  name: 'SlotPicker',
  schema: z.strictObject({
    searchId: z
      .number()
      .int()
      .positive()
      .describe('The searchId that find_free_slots returned. A number without quotes, such as 12.'),
  }),
} satisfies ComponentApi
