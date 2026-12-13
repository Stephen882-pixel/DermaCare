import { clinicDay, formatShortDate, formatTime, formatWeekday } from '@dermacare/shared'
import createError from 'http-errors'
import { repeatSlotSearch } from '../../appointments/index.ts'
import type { Question } from '../../conversations/index.ts'
import type { SendActionDto } from '../dtos/send-action.dto.ts'
import { describeTime } from '../tools/describe.ts'

export async function describeAction({ action }: SendActionDto): Promise<Question> {
  const { searchId, practitionerId, startsAt } = action.context
  const { search, slots } = await repeatSlotSearch(searchId)
  const slot = slots.find(
    (free) => free.practitioner.id === practitionerId && free.startsAt === startsAt.toISOString(),
  )
  if (!slot) throw createError(409, 'This time is no longer free. Choose another one.')

  const { practitioner } = slot
  const { date } = clinicDay(startsAt)
  const patient = search.patientId
    ? `It is for patientId ${search.patientId}.`
    : 'When it is not clear which patient it is for, ask me first.'
  return {
    shown: `${formatWeekday(date)} ${formatShortDate(date)}, ${formatTime(startsAt)} with ${practitioner.name}`,
    written: `I choose this free time: ${describeTime(slot.startsAt)} with ${practitioner.name} (practitionerId ${practitioner.id}, serviceId ${search.serviceId}). ${patient}`,
  }
}
