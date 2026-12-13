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

export async function listMessages(userId: number, conversationId: number) {
  await findConversation(userId, conversationId)
  return toChatMessageDtos(await conversationRepository.findChatEvents(conversationId))
}

export async function addQuestion(userId: number, conversationId: number, text: string) {
  const conversation = await findConversation(userId, conversationId)
  const earlierEvents = await conversationRepository.findChatEvents(conversationId)
  if (earlierEvents.length === 0)
    await conversation.update({ title: text.slice(0, maxTitleLength) })

  const question = await conversationRepository.createChatEvent({
    conversationId,
    role: 'user',
    modelMessage: { role: 'user', content: text },
    shownText: text,
  })
  return [...earlierEvents, question].map(({ modelMessage }) => modelMessage)
}

export async function addAnswer(conversationId: number, text: string, shownText = text) {
  await conversationRepository.createChatEvent({
    conversationId,
    role: 'assistant',
    modelMessage: { role: 'assistant', content: text },
    shownText,
  })
}

type ToolMessage = { role: 'tool'; tool_call_id: string; content: string }

export async function addToolRound(
  conversationId: number,
  request: object,
  results: ToolMessage[],
) {
  await conversationRepository.createChatEvents([
    { conversationId, role: 'assistant', modelMessage: request, shownText: null },
    ...results.map((result) => ({
      conversationId,
      role: 'tool' as const,
      modelMessage: result,
      shownText: null,
    })),
  ])
}
