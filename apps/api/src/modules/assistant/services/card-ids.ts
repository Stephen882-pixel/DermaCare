import type { AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions'
import type { Connector } from '../connector.ts'

export function createIdFinder(ids: Connector['cards']['ids']) {
  function find(value: unknown): string[] {
    if (typeof value !== 'object' || value === null) return []
    return Object.entries(value).flatMap(([name, inner]) => {
      const single = name.replace(/s$/, '')
      if (Array.isArray(inner) && single in ids) return inner.map((id) => `${single} ${id}`)
      return name in ids ? `${name} ${inner}` : find(inner)
    })
  }

  const findInResults = (messages: ChatCompletionMessageParam[]) =>
    messages.flatMap(({ role, content }) =>
      role === 'tool' ? find(JSON.parse(String(content))) : [],
    )

  const findInCards = (messages: AgentToRendererMessage[]) =>
    messages.flatMap((message) => {
      if ('createSurface' in message) return (message.createSurface.components ?? []).flatMap(find)
      if ('updateComponents' in message) return message.updateComponents.components.flatMap(find)
      return []
    })

  function writeLinks(returnedIds: string[], a2ui: AgentToRendererMessage[]) {
    const shownIds = findInCards(a2ui)
    return [...new Set(returnedIds)]
      .filter((returned) => !shownIds.includes(returned))
      .map((returned) => {
        const [name, id] = returned.split(' ')
        const { page } = ids[name]
        return page ? `\n\n${page}${id}` : ''
      })
      .join('')
  }

  return { findInResults, findInCards, writeLinks }
}
