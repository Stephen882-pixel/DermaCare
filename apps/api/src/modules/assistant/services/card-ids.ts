import type { AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions'

const pageOf: Record<string, string | null> = {
  planId: '/plans/',
  coursePlanId: '/course-plans/',
  searchId: null,
  billId: null,
  paymentRequestId: null,
  patientId: null,
  week: null,
  bookingId: null,
}

function findIds(value: unknown): string[] {
  if (typeof value !== 'object' || value === null) return []
  return Object.entries(value).flatMap(([name, inner]) => {
    if (name === 'bookingIds') return (inner as number[]).map((id) => `bookingId ${id}`)
    return name in pageOf ? `${name} ${inner}` : findIds(inner)
  })
}

export function findIdsInResults(messages: ChatCompletionMessageParam[]) {
  return messages.flatMap(({ role, content }) =>
    role === 'tool' ? findIds(JSON.parse(String(content))) : [],
  )
}

export function findIdsInCards(messages: AgentToRendererMessage[]) {
  return messages.flatMap((message) => {
    if ('createSurface' in message) {
      return (message.createSurface.components ?? []).flatMap(findIds)
    }
    if ('updateComponents' in message) {
      return message.updateComponents.components.flatMap(findIds)
    }
    return []
  })
}

export function writeLinks(returnedIds: string[], a2ui: AgentToRendererMessage[]) {
  const shownIds = findIdsInCards(a2ui)
  return [...new Set(returnedIds)]
    .filter((returned) => !shownIds.includes(returned))
    .map((returned) => {
      const [name, id] = returned.split(' ')
      return pageOf[name] ? `\n\n${pageOf[name]}${id}` : ''
    })
    .join('')
}
