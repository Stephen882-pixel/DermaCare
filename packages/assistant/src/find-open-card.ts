import type { AgentToRendererMessage } from '@a2ui/web_core/v1_0'

type SavedEvent = { a2ui: AgentToRendererMessage[]; closesCards: boolean }

function hasCard(messages: AgentToRendererMessage[], names: string[]) {
  return messages
    .flatMap((message) => ('createSurface' in message && message.createSurface.components) || [])
    .some(({ component }) => names.includes(component))
}

export function findOpenCard<Event extends SavedEvent>(events: Event[], usedOnce: string[]) {
  const newest = events.findLast(({ a2ui, closesCards }) => closesCards || hasCard(a2ui, usedOnce))
  return newest?.closesCards ? undefined : newest
}
