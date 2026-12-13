import { Router } from 'express'
import {
  listConversations,
  listMessages,
  startConversation,
} from '../controllers/conversation.controller.ts'

export const conversationRoutes = Router()

conversationRoutes.get('/', listConversations)
conversationRoutes.post('/', startConversation)
conversationRoutes.get('/:id/messages', listMessages)
