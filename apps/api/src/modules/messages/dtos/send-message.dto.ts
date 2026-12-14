import { z } from 'zod'

export const sendMessageDto = z.object({
  text: z.string().trim().min(1, 'Write a message').max(320, 'Keep it under 320 characters'),
})

export const sendToSeveralDto = sendMessageDto.extend({
  appointmentIds: z.array(z.int32().positive()).min(1).max(50),
})

export type SendToSeveralDto = z.infer<typeof sendToSeveralDto>
