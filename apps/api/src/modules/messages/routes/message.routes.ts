import { Router } from 'express'
import { findRecipients, listMessages, sendToSeveral } from '../controllers/message.controller.ts'

export const messageRoutes = Router()

messageRoutes.get('/', listMessages)
messageRoutes.post('/', sendToSeveral)
messageRoutes.get('/recipients', findRecipients)
