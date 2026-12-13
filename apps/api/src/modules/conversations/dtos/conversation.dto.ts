import { cardsToUseOnce, type AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatMessageDto, ConversationDto } from '@dermacare/shared'
import type { ChatEvent } from '../models/chat-event.model.ts'
import type { Conversation } from '../models/conversation.model.ts'

export function toConversationDto({ id, title, createdAt }: Conversation): ConversationDto {
  return { id, title, createdAt: createdAt.toISOString() }
}

function canBeUsed(messages: AgentToRendererMessage[]) {
  return messages
    .flatMap((message) => ('createSurface' in message && message.createSurface.components) || [])
    .some(({ component }) => cardsToUseOnce.includes(component))
}

// Only the newest of these cards can be used, and only until it was used.
function findOpenEvent(events: ChatEvent[]) {
  const newest = events.findLast(({ a2ui, closesCards }) => closesCards || canBeUsed(a2ui))
  return newest?.closesCards ? undefined : newest
}

export function toChatMessageDtos(events: ChatEvent[]): ChatMessageDto[] {
  const openId = findOpenEvent(events)?.id
  return events.flatMap(({ id, role, shownText, a2ui, createdAt }) =>
    role === 'tool' || shownText === null
      ? []
      : {
          id,
          role,
          text: shownText,
          a2ui,
          isOpen: id === openId,
          createdAt: createdAt.toISOString(),
        },
  )
}
