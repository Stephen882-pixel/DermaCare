import type { Message, MessageKind } from '../models/message.model.ts'

export type MessageDraftDto = {
  kind: MessageKind
  phone: string
  text: string
}

export type MessageDto = MessageDraftDto & {
  id: number
  appointmentId: number
  patient: { id: number; name: string }
  sentAt: string
}

export function toMessageDto(message: Message): MessageDto {
  const { id, kind, phone, text, appointmentId, patient, createdAt } = message
  return {
    id,
    kind,
    phone,
    text,
    appointmentId,
    patient: { id: patient.id, name: patient.name },
    sentAt: createdAt.toISOString(),
  }
}
