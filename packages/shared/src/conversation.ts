export type ConversationDto = {
  id: number
  title: string
  createdAt: string
}

export type ChatMessageDto = {
  id: number
  role: 'user' | 'assistant'
  text: string
  createdAt: string
}
