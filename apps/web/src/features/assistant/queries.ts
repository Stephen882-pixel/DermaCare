import type { ChatMessageDto, ConversationDto } from '@dermacare/shared'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api.ts'

export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: () => api<ConversationDto[]>('/conversations'),
  })
}

export const messagesKey = (conversationId: number | null) => ['chat-messages', conversationId]

export function useChatMessages(conversationId: number | null) {
  return useQuery({
    queryKey: messagesKey(conversationId),
    queryFn: () => api<ChatMessageDto[]>(`/conversations/${conversationId}/messages`),
    enabled: conversationId !== null,
  })
}
