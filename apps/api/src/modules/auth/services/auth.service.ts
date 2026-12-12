import type { LoginResultDto } from '@dermacare/shared'
import { compare } from 'bcryptjs'
import createError from 'http-errors'
import type { LoginDto } from '../dtos/login.dto.ts'
import { toUserDto } from '../dtos/user.dto.ts'
import { findUserByEmail } from '../repositories/user.repository.ts'
import { createToken } from './token.service.ts'

export async function login({ email, password }: LoginDto): Promise<LoginResultDto> {
  const user = await findUserByEmail(email)

  if (!user || !(await compare(password, user.passwordHash))) {
    throw createError(401, 'Wrong email or password')
  }

  return { token: createToken(user.id), user: toUserDto(user) }
}
