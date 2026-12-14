import { z } from 'zod'

// The connector checks the values of each surface.
export const sendMessageDto = z.object({
  text: z.string().trim().min(1, 'Write a message').max(2000, 'Keep it under 2,000 characters'),
  a2uiRendererDataModel: z
    .object({
      version: z.literal('1.0'),
      surfaces: z.record(z.string(), z.record(z.string(), z.unknown())),
    })
    .optional(),
})

export type SendMessageDto = z.infer<typeof sendMessageDto>
