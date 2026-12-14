import { defineAction } from '@dermacare/assistant'
import { describeSlot } from '@dermacare/shared'
import createError from 'http-errors'
import { z } from 'zod'
import { futureTime } from '../../../shared/dtos/future-time.dto.ts'
import { repeatSlotSearch } from '../../appointments/index.ts'
import { getMessages } from '../../messages/index.ts'
import { getPatient } from '../../patients/index.ts'
import { describeTime } from '../tools/describe.ts'

const id = z.int32().positive()

const chooseTime = defineAction({
  input: z.object({ searchId: id, practitionerId: id, startsAt: futureTime }),
  describe: async ({ searchId, practitionerId, startsAt }) => {
    const { search, slots } = await repeatSlotSearch(searchId)
    const slot = slots.find(
      (free) => free.practitioner.id === practitionerId && free.startsAt === startsAt.toISOString(),
    )
    if (!slot) throw createError(409, 'This time is no longer free. Choose another one.')

    const { practitioner } = slot
    const moved = search.ignoredAppointmentId
    const patient = search.patientId
      ? `It is for patientId ${search.patientId}.`
      : 'When it is not clear which patient it is for, ask me first.'
    return {
      shown: describeSlot(slot),
      written: `I choose this free time${moved ? ` for moving bookingId ${moved}` : ''}: ${describeTime(slot.startsAt)} with ${practitioner.name} (practitionerId ${practitioner.id}, serviceId ${search.serviceId}). ${patient}`,
    }
  },
})

const patientRegistered = defineAction({
  input: z.object({ patientId: id }),
  describe: async ({ patientId }) => {
    const { name } = await getPatient(patientId)
    return {
      shown: `Registered ${name}`,
      written: `I registered ${name} (patientId ${patientId}) with the form. If I asked for something else for them, go on with it now. If not, only say in one short sentence that they are registered.`,
    }
  },
})

const messageSent = defineAction({
  input: z.object({ messageIds: z.array(id).min(1).max(50) }),
  describe: async ({ messageIds }) => {
    const messages = await getMessages(messageIds)
    if (messages.length === 0) throw createError(404, 'Message not found')
    const names = messages.map(({ patient }) => patient.name)
    const recipients = names.length > 3 ? `${names.length} patients` : names.join(', ')
    return {
      shown: `Sent the message to ${recipients}`,
      written: `I sent this message to ${names.join(', ')} with the card: ${JSON.stringify(messages[0].text)}. If I asked for something else, go on with it now. If not, only say in one short sentence that it is sent.`,
    }
  },
})

export const actions = {
  choose_time: chooseTime,
  patient_registered: patientRegistered,
  message_sent: messageSent,
}
