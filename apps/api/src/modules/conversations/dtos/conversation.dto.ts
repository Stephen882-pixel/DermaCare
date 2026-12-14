import type { AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatMessageDto, ConversationDto } from '@dermacare/shared'
import type { ChatEvent } from '../models/chat-event.model.ts'
import type { Conversation } from '../models/conversation.model.ts'

export function toConversationDto({ id, title, createdAt }: Conversation): ConversationDto {
  return { id, title, createdAt: createdAt.toISOString() }
}

function hasCard(messages: AgentToRendererMessage[], names: string[]) {
  return messages
    .flatMap((message) => ('createSurface' in message && message.createSurface.components) || [])
    .some(({ component }) => names.includes(component))
}

function findOpenEvent(events: ChatEvent[], usedOnce: string[]) {
  const newest = events.findLast(({ a2ui, closesCards }) => closesCards || hasCard(a2ui, usedOnce))
  return newest?.closesCards ? undefined : newest
}

export function toChatMessageDtos(events: ChatEvent[], usedOnce: string[]): ChatMessageDto[] {
  const openId = findOpenEvent(events, usedOnce)?.id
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
