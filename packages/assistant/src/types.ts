import type { AgentToRendererMessage } from '@a2ui/web_core/v1_0'

// What the website receives while the assistant answers.
export type ChatStreamDto =
  | { type: 'text'; text: string }
  | { type: 'working'; text: string }
  | { type: 'a2ui'; messages: AgentToRendererMessage[] }
  | { type: 'done' }
  | { type: 'error'; error: string }
