import { Router } from 'express'
import { addWalkIn, listWaitingPatients } from '../controllers/waiting-room.controller.ts'

export const waitingRoomRoutes = Router()

waitingRoomRoutes.get('/', listWaitingPatients)
waitingRoomRoutes.post('/', addWalkIn)
