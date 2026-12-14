import { describeSlot } from '@dermacare/shared'
import createError from 'http-errors'
import { repeatSlotSearch } from '../../appointments/index.ts'
import type { Question } from '../../conversations/index.ts'
import { getMessages } from '../../messages/index.ts'
import { getPatient } from '../../patients/index.ts'
import type {
  ChosenTime,
  RegisteredPatient,
  SendActionDto,
  SentMessages,
} from '../dtos/send-action.dto.ts'
import { describeTime } from '../tools/describe.ts'

async function describeChosenTime(chosen: ChosenTime): Promise<Question> {
  const { searchId, practitionerId, startsAt } = chosen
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
    closesCards: true,
    shown: describeSlot(slot),
    written: `I choose this free time${moved ? ` for moving bookingId ${moved}` : ''}: ${describeTime(slot.startsAt)} with ${practitioner.name} (practitionerId ${practitioner.id}, serviceId ${search.serviceId}). ${patient}`,
  }
}

async function describeRegistered({ patientId }: RegisteredPatient): Promise<Question> {
  const { name } = await getPatient(patientId)
  return {
    closesCards: true,
    shown: `Registered ${name}`,
    written: `I registered ${name} (patientId ${patientId}) with the form. If I asked for something else for them, go on with it now. If not, only say in one short sentence that they are registered.`,
  }
}

async function describeSent({ messageIds }: SentMessages): Promise<Question> {
  const messages = await getMessages(messageIds)
  if (messages.length === 0) throw createError(404, 'Message not found')
  const names = messages.map(({ patient }) => patient.name)
  const recipients = names.length > 3 ? `${names.length} patients` : names.join(', ')
  return {
    closesCards: true,
    shown: `Sent the message to ${recipients}`,
    written: `I sent this message to ${names.join(', ')} with the card: ${JSON.stringify(messages[0].text)}. If I asked for something else, go on with it now. If not, only say in one short sentence that it is sent.`,
  }
}

export function describeAction({ action }: SendActionDto) {
  if (action.name === 'choose_time') return describeChosenTime(action.context)
  if (action.name === 'patient_registered') return describeRegistered(action.context)
  return describeSent(action.context)
}
