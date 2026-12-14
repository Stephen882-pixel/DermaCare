import type { Answer, Question, ToolResult } from '@dermacare/assistant'
import createError from 'http-errors'
import { toChatMessageDtos, toConversationDto } from '../dtos/conversation.dto.ts'
import * as conversationRepository from '../repositories/conversation.repository.ts'

const maxTitleLength = 60

export async function listConversations(userId: number) {
  const conversations = await conversationRepository.findConversations(userId)
  return conversations.map(toConversationDto)
}

export async function startConversation(userId: number) {
  return toConversationDto(await conversationRepository.createConversation(userId))
}

async function findConversation(userId: number, id: number) {
  const conversation = await conversationRepository.findConversation(userId, id)
  if (!conversation) throw createError(404, 'Conversation not found')
  return conversation
}

export async function listMessages(userId: number, conversationId: number, usedOnce: string[]) {
  await findConversation(userId, conversationId)
  return toChatMessageDtos(await conversationRepository.findChatEvents(conversationId), usedOnce)
}

export async function addQuestion(
  userId: number,
  conversationId: number,
  { shown, written, closesCards }: Question,
) {
  const conversation = await findConversation(userId, conversationId)
  const earlierEvents = await conversationRepository.findChatEvents(conversationId)
  if (earlierEvents.length === 0)
    await conversation.update({ title: shown.slice(0, maxTitleLength) })

  const question = await conversationRepository.createChatEvent({
    conversationId,
    role: 'user',
    modelMessage: { role: 'user', content: written },
    shownText: shown,
    closesCards,
  })
  return [...earlierEvents, question].map(({ modelMessage }) => modelMessage)
}

export async function addAnswer(conversationId: number, { written, text, a2ui }: Answer) {
  await conversationRepository.createChatEvent({
    conversationId,
    role: 'assistant',
    modelMessage: { role: 'assistant', content: written },
    shownText: text.trim(),
    a2ui,
  })
}

export async function addToolRound(
  conversationId: number,
  request: object,
  results: ToolResult[],
  closesCards: boolean,
) {
  await conversationRepository.createChatEvents([
    { conversationId, role: 'assistant', modelMessage: request, shownText: null, closesCards },
    ...results.map((result) => ({
      conversationId,
      role: 'tool' as const,
      modelMessage: result,
      shownText: null,
    })),
  ])
}
