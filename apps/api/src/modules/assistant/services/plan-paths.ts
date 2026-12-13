import type { AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions'

const linkTo: Record<string, string> = { planId: '/plans/', coursePlanId: '/course-plans/' }

function findPlanPaths(result: object) {
  return Object.entries(result).flatMap(([key, id]) => (key in linkTo ? linkTo[key] + id : []))
}

export function findPathsInResults(messages: ChatCompletionMessageParam[]) {
  return messages.flatMap(({ role, content }) =>
    role === 'tool' ? findPlanPaths(JSON.parse(String(content))) : [],
  )
}

export function findPathsInCards(messages: AgentToRendererMessage[]) {
  return messages.flatMap((message) => {
    if ('createSurface' in message) {
      return (message.createSurface.components ?? []).flatMap(findPlanPaths)
    }
    if ('updateComponents' in message) {
      return message.updateComponents.components.flatMap(findPlanPaths)
    }
    return []
  })
}
