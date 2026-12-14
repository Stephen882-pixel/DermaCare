import { Router } from 'express'
import {
  listConversations,
  listMessages,
  startConversation,
} from '../controllers/conversation.controller.ts'

export function createConversationRoutes(cardsUsedOnce: string[]) {
  const routes = Router()

  routes.get('/', listConversations)
  routes.post('/', startConversation)
  routes.get('/:id/messages', listMessages(cardsUsedOnce))
  return routes
}
