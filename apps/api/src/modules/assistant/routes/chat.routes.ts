import { Router } from 'express'
import { sendAction, sendMessage } from '../controllers/chat.controller.ts'

export const chatRoutes = Router()

chatRoutes.post('/:id/messages', sendMessage)
chatRoutes.post('/:id/actions', sendAction)
