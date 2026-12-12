import type { RequestHandler } from 'express'
import createError from 'http-errors'
import { readUserId } from '../services/token.service.ts'

export const requireLogin: RequestHandler = (req, res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? []
  if (scheme !== 'Bearer' || !token) throw createError(401, 'Please log in')

  res.locals.userId = readUserId(token)
  next()
}
