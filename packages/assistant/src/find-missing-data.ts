import type { AgentToRendererMessage } from '@a2ui/web_core/v1_0'

const firstKey = (path = '') => path.split('/')[1]

export function findPaths(message: AgentToRendererMessage) {
  const components = ('createSurface' in message && message.createSurface.components) || []
  return components
    .flatMap((component) => Object.values(component))
    .flatMap((value): string[] => Object(value)['@path'] ?? [])
}

export function findMissingData(messages: AgentToRendererMessage[]) {
  const written = messages.flatMap((message) => {
    if ('createSurface' in message) return Object.keys(message.createSurface.dataModel ?? {})
    return 'updateDataModel' in message ? firstKey(message.updateDataModel.path) : []
  })
  return messages.flatMap(findPaths).find((path) => !written.includes(firstKey(path)))
}
