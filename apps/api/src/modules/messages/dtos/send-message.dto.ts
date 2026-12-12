import { z } from 'zod'

export const sendMessageDto = z.object({ text: z.string().trim().min(1).max(320) })
