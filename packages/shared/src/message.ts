export type MessageKind = 'booked' | 'moved' | 'cancelled' | 'correction' | 'other'

export type MessageDraftDto = {
  kind: MessageKind
  phone: string
  text: string
}

export type RecipientDto = {
  appointmentId: number
  patient: { id: number; name: string }
  phone: string
}

export type MessageDto = MessageDraftDto & {
  id: number
  appointmentId: number
  patient: { id: number; name: string }
  sentAt: string
}
