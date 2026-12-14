import type { ChatMessageDto, ConversationDto } from '@dermacare/assistant/types'
import { useQuery } from '@tanstack/react-query'
import type { AssistantApp } from './assistant-app.ts'

type Request = AssistantApp['request']

async function fetchJson<Result>(request: Request, path: string): Promise<Result> {
  const response = await request(path)
  return response.json()
}

export function useConversations(request: Request) {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: () => fetchJson<ConversationDto[]>(request, '/conversations'),
  })
}

export const messagesKey = (conversationId: number | null) => ['chat-messages', conversationId]

export function useChatMessages(request: Request, conversationId: number | null) {
  return useQuery({
    queryKey: messagesKey(conversationId),
    queryFn: () =>
      fetchJson<ChatMessageDto[]>(request, `/conversations/${conversationId}/messages`),
    enabled: conversationId !== null,
  })
}
