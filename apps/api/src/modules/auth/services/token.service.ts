import createError from 'http-errors'
import jwt from 'jsonwebtoken'
import { config } from '../../../config.ts'

export function createToken(userId: number) {
  return jwt.sign({}, config.JWT_SECRET, { subject: String(userId), expiresIn: '12h' })
}

export function readUserId(token: string) {
  try {
    const payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] })
    return Number(payload.sub)
  } catch {
    throw createError(401, 'Please log in again')
  }
}
