import type { ChatMessageDto, ConversationDto } from '@dermacare/shared'
import type { ChatEvent } from '../models/chat-event.model.ts'
import type { Conversation } from '../models/conversation.model.ts'

export function toConversationDto({ id, title, createdAt }: Conversation): ConversationDto {
  return { id, title, createdAt: createdAt.toISOString() }
}

export function toChatMessageDtos(events: ChatEvent[]): ChatMessageDto[] {
  return events.flatMap(({ id, role, shownText, a2ui, createdAt }) =>
    role === 'tool' || shownText === null
      ? []
      : { id, role, text: shownText, a2ui, createdAt: createdAt.toISOString() },
  )
}
