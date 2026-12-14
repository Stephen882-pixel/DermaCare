import express from 'express'
import createError from 'http-errors'
import { eventRoutes } from './modules/activity/index.ts'
import { appointmentRoutes, slotRoutes, waitingRoomRoutes } from './modules/appointments/index.ts'
import { clinicConnector, createChatRoutes } from './modules/assistant/index.ts'
import { authRoutes, requireLogin } from './modules/auth/index.ts'
import { billRoutes, paymentRequestRoutes } from './modules/bills/index.ts'
import { createConversationRoutes } from './modules/conversations/index.ts'
import { courseRoutes } from './modules/courses/index.ts'
import { appointmentMessageRoutes, messageRoutes } from './modules/messages/index.ts'
import { overviewRoutes } from './modules/overview/index.ts'
import { patientRoutes } from './modules/patients/index.ts'
import { absenceRoutes, planRoutes } from './modules/plans/index.ts'
import { practitionerRoutes } from './modules/practitioners/index.ts'
import { errorHandler } from './shared/error-handler.ts'

export const app = express()

app.use(express.json())

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api/auth', authRoutes)
app.use('/api', requireLogin)
app.use('/api/appointments', appointmentRoutes, appointmentMessageRoutes)
app.use('/api/slots', slotRoutes)
app.use('/api/waiting-room', waitingRoomRoutes)
app.use('/api/bills', billRoutes)
app.use('/api/chat', createChatRoutes(clinicConnector))
app.use('/api/conversations', createConversationRoutes(clinicConnector.cards.usedOnce))
app.use('/api/courses', courseRoutes)
app.use('/api/events', eventRoutes)
app.use('/api/messages', messageRoutes)
app.use('/api/overview', overviewRoutes)
app.use('/api/patients', patientRoutes)
app.use('/api/payment-requests', paymentRequestRoutes)
app.use('/api/plans', planRoutes)
app.use('/api/practitioners', practitionerRoutes, absenceRoutes)

app.use(() => {
  throw createError(404, 'Not found')
})
app.use(errorHandler)
