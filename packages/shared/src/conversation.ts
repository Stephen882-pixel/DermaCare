import type { AgentToRendererMessage } from '@dermacare/catalog'

export type ConversationDto = {
  id: number
  title: string
  createdAt: string
}

export type ChatMessageDto = {
  id: number
  role: 'user' | 'assistant'
  text: string
  a2ui: AgentToRendererMessage[]
  isOpen: boolean
  createdAt: string
}
