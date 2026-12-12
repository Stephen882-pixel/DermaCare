import { z } from 'zod'

export const loginDto = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1),
})

export type LoginDto = z.infer<typeof loginDto>
