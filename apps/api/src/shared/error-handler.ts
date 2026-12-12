import type { ErrorRequestHandler } from 'express'
import { isHttpError } from 'http-errors'
import { ZodError, z } from 'zod'

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error)

  if (error instanceof ZodError) {
    const { fieldErrors } = z.flattenError(error)
    res.status(400).json({ error: 'Some fields are not valid', fields: fieldErrors })
    return
  }

  if (isHttpError(error) && error.expose) {
    res.status(error.status).json({ error: error.message })
    return
  }

  console.error(error)
  res.status(500).json({ error: 'Something went wrong' })
}
