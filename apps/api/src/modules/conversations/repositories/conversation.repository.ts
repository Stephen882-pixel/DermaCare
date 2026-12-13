import type { CreationAttributes } from 'sequelize'
import { ChatEvent } from '../models/chat-event.model.ts'
import { Conversation } from '../models/conversation.model.ts'

const maxResults = 50

export function findConversations(userId: number) {
  return Conversation.findAll({ where: { userId }, order: [['id', 'DESC']], limit: maxResults })
}

export function findConversation(userId: number, id: number) {
  return Conversation.findOne({ where: { id, userId } })
}

export function createConversation(userId: number) {
  return Conversation.create({ userId })
}

export function findChatEvents(conversationId: number) {
  return ChatEvent.findAll({ where: { conversationId }, order: ['id'] })
}

export function createChatEvent(data: CreationAttributes<ChatEvent>) {
  return ChatEvent.create(data)
}

export function createChatEvents(events: CreationAttributes<ChatEvent>[]) {
  return ChatEvent.bulkCreate(events)
}
