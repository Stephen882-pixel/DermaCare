import type { Connector } from '@dermacare/assistant'
import { Router } from 'express'
import { createChatController } from '../controllers/chat.controller.ts'

export function createChatRoutes(connector: Connector) {
  const { sendMessage, sendAction } = createChatController(connector)
  const routes = Router()

  routes.post('/:id/messages', sendMessage)
  routes.post('/:id/actions', sendAction)
  return routes
}
