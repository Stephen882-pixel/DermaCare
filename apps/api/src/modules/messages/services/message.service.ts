import type { AppointmentDto, MessageDraftDto, RecipientDto } from '@dermacare/shared'
import createError from 'http-errors'
import type { CreationAttributes, Transaction } from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { recordActivity } from '../../activity/index.ts'
import { getAppointment } from '../../appointments/index.ts'
import type { ListMessagesDto } from '../dtos/list-messages.dto.ts'
import type { SendToSeveralDto } from '../dtos/send-message.dto.ts'
import { toMessageDto } from '../dtos/message.dto.ts'
import type { Message } from '../models/message.model.ts'
import * as messageRepository from '../repositories/message.repository.ts'
import { sms } from './sms.ts'
import { writeBooked, writeCancelled, writeMoved } from './texts.ts'

export async function listMessages({ patientId }: ListMessagesDto) {
  const messages = await messageRepository.findMessages(patientId ? { patientId } : {})
  return messages.map(toMessageDto)
}

export async function getMessages(ids: number[]) {
  return (await messageRepository.findMessagesByIds(ids)).map(toMessageDto)
}

async function writeDraft(appointment: AppointmentDto): Promise<MessageDraftDto> {
  const { id, status, patient, practitioner } = appointment
  const { phone } = patient
  const booking = {
    patientName: patient.name,
    practitionerName: practitioner.name,
    startsAt: new Date(appointment.startsAt),
  }

  if (status === 'cancelled') return { kind: 'cancelled', phone, text: writeCancelled(booking) }
  if (status !== 'booked') {
    throw createError(409, 'There is no message for a booking that has started or was missed')
  }

  const hasEarlierMessage = (await messageRepository.countBookingMessages(id)) > 0
  return hasEarlierMessage
    ? { kind: 'moved', phone, text: writeMoved(booking) }
    : { kind: 'booked', phone, text: writeBooked(booking) }
}

export async function draftMessage(appointmentId: number) {
  return writeDraft(await getAppointment(appointmentId))
}

export async function sendMessage(
  userId: number,
  message: CreationAttributes<Message>,
  transaction: Transaction,
) {
  const { id } = await messageRepository.createMessage(message, transaction)
  await recordActivity(userId, 'message.sent', { messageId: id }, transaction)
  await sms.send(message.phone, message.text)
  return id
}

export async function sendAppointmentMessage(userId: number, appointmentId: number, text: string) {
  const appointment = await getAppointment(appointmentId)
  const { kind, phone } = await writeDraft(appointment)

  const messageId = await sequelize.transaction((transaction) =>
    sendMessage(
      userId,
      { patientId: appointment.patient.id, appointmentId, kind, phone, text },
      transaction,
    ),
  )
  return toMessageDto(await messageRepository.findMessageById(messageId))
}

// Someone with two bookings gets the message once.
export async function findRecipients(appointmentIds: number[]): Promise<RecipientDto[]> {
  const appointments = await Promise.all(appointmentIds.map(getAppointment))
  const recipients = appointments.map(({ id, patient: { phone, ...patient } }) => ({
    appointmentId: id,
    patient,
    phone,
  }))
  return [...new Map(recipients.map((recipient) => [recipient.patient.id, recipient])).values()]
}

export async function sendToSeveral(userId: number, { appointmentIds, text }: SendToSeveralDto) {
  const recipients = await findRecipients(appointmentIds)
  const ids = await sequelize.transaction(async (transaction) => {
    const sent: number[] = []
    for (const { appointmentId, patient, phone } of recipients) {
      const message = { patientId: patient.id, appointmentId, kind: 'other' as const, phone, text }
      sent.push(await sendMessage(userId, message, transaction))
    }
    return sent
  })
  return getMessages(ids)
}
