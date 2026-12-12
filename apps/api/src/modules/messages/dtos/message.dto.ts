import type { MessageDto } from '@dermacare/shared'
import type { Message } from '../models/message.model.ts'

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
