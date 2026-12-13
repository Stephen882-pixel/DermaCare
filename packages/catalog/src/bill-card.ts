import type { ComponentApi } from '@a2ui/web_core'
import { z } from 'zod'

export const billCard = {
  name: 'BillCard',
  schema: z.strictObject({
    billId: z
      .number()
      .int()
      .positive()
      .describe('A billId that a tool returned. A number without quotes, such as 12.'),
  }),
} satisfies ComponentApi
