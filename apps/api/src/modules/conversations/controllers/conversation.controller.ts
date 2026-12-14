import type { RequestHandler } from 'express'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import * as conversationService from '../services/conversation.service.ts'

export const listConversations: RequestHandler = async (_req, res) => {
  res.json(await conversationService.listConversations(res.locals.userId))
}

export const startConversation: RequestHandler = async (_req, res) => {
  res.status(201).json(await conversationService.startConversation(res.locals.userId))
}

export function listMessages(cardsUsedOnce: string[]): RequestHandler {
  return async (req, res) => {
    const { id } = idParamDto.parse(req.params)
    res.json(await conversationService.listMessages(res.locals.userId, id, cardsUsedOnce))
  }
}
