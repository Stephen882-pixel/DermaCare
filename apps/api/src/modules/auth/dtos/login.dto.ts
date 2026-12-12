import { z } from 'zod'
import type { UserDto } from './user.dto.ts'

export const loginDto = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1),
})

export type LoginDto = z.infer<typeof loginDto>

export type LoginResultDto = {
  token: string
  user: UserDto
}
