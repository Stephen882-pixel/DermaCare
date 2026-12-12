import { Router } from 'express'
import { listMessages } from '../controllers/message.controller.ts'

export const messageRoutes = Router()

messageRoutes.get('/', listMessages)
