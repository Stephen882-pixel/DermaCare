import type { RequestHandler } from 'express'
import * as practitionerService from '../services/practitioner.service.ts'

export const listPractitioners: RequestHandler = async (_req, res) => {
  res.json(await practitionerService.listPractitioners())
}
