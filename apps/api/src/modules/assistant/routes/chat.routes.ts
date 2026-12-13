import { Router } from 'express'
import { sendMessage } from '../controllers/chat.controller.ts'

export const chatRoutes = Router()

chatRoutes.post('/:id/messages', sendMessage)
