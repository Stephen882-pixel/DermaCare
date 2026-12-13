import { z } from 'zod'

export const sendMessageDto = z.object({
  text: z.string().trim().min(1, 'Write a message').max(2000, 'Keep it under 2,000 characters'),
})
