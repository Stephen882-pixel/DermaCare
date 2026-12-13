import type { AgentToRendererMessage } from '@dermacare/catalog'

export type ChatStreamDto =
  | { type: 'text'; text: string }
  | { type: 'working'; text: string }
  | { type: 'a2ui'; messages: AgentToRendererMessage[] }
  | { type: 'done' }
  | { type: 'error'; error: string }
