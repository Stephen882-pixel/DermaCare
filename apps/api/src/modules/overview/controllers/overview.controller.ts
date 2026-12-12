import type { RequestHandler } from 'express'
import { getOverviewDto } from '../dtos/get-overview.dto.ts'
import * as overviewService from '../services/overview.service.ts'

export const getOverview: RequestHandler = async (req, res) => {
  res.json(await overviewService.getOverview(getOverviewDto.parse(req.query)))
}
