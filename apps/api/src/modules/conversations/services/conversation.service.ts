import createError from 'http-errors'
import { toChatMessageDtos, toConversationDto } from '../dtos/conversation.dto.ts'
import * as conversationRepository from '../repositories/conversation.repository.ts'

export async function listConversations(userId: number) {
  const conversations = await conversationRepository.findConversations(userId)
  return conversations.map(toConversationDto)
}

export async function startConversation(userId: number) {
  return toConversationDto(await conversationRepository.createConversation(userId))
}

export async function listMessages(userId: number, conversationId: number) {
  const conversation = await conversationRepository.findConversation(userId, conversationId)
  if (!conversation) throw createError(404, 'Conversation not found')
  return toChatMessageDtos(await conversationRepository.findChatEvents(conversationId))
}
