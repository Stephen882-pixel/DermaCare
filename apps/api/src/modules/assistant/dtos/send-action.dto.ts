import { z } from 'zod'
import { futureTime } from '../../../shared/dtos/future-time.dto.ts'

const id = z.int32().positive()

const chooseTime = z.object({
  name: z.literal('choose_time'),
  context: z.object({ searchId: id, practitionerId: id, startsAt: futureTime }),
})

const patientRegistered = z.object({
  name: z.literal('patient_registered'),
  context: z.object({ patientId: id }),
})

const messageSent = z.object({
  name: z.literal('message_sent'),
  context: z.object({ messageIds: z.array(id).min(1).max(50) }),
})

export const sendActionDto = z.object({
  version: z.literal('1.0'),
  action: z.discriminatedUnion('name', [chooseTime, patientRegistered, messageSent]),
})

export type SendActionDto = z.infer<typeof sendActionDto>
export type ChosenTime = z.infer<typeof chooseTime>['context']
export type RegisteredPatient = z.infer<typeof patientRegistered>['context']
export type SentMessages = z.infer<typeof messageSent>['context']
