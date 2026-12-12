import type { User } from '../models/user.model.ts'

export type UserDto = {
  id: number
  name: string
  email: string
}

export function toUserDto({ id, name, email }: User): UserDto {
  return { id, name, email }
}
