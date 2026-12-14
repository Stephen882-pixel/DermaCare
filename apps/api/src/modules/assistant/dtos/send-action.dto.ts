import { z } from 'zod'

// The connector checks the context, because every action has another one.
export const sendActionDto = z.object({
  version: z.literal('1.0'),
  action: z.object({ name: z.string(), context: z.unknown() }),
})

export type SendActionDto = z.infer<typeof sendActionDto>
