import type { UserDto } from '@dermacare/shared'
import type { User } from '../models/user.model.ts'

export function toUserDto({ id, name, email }: User): UserDto {
  return { id, name, email }
}
