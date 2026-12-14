import type { ActionPayload, AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatMessageDto, ChatStreamDto, ConversationDto } from '@dermacare/shared'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { api, ApiError, request } from '../../shared/api.ts'
import { readEvents } from '../../shared/read-events.ts'
import type { OpenCard } from './a2ui-surfaces.tsx'
import type { AssistantApp } from './assistant-app.ts'
import { messagesKey, useChatMessages, useConversations } from './queries.ts'
import type { CardState } from './usable-card.tsx'

type Exchange = {
  question: string
  answer: string
  a2ui: AgentToRendererMessage[]
  isAction: boolean
  working: string | null
  earlierCount: number
}

function applyEvent(exchange: Exchange, event: ChatStreamDto): Exchange {
  if (event.type === 'working') return { ...exchange, answer: '', a2ui: [], working: event.text }
  if (event.type === 'a2ui') return { ...exchange, a2ui: [...exchange.a2ui, ...event.messages] }
  if (event.type !== 'text') return exchange
  return { ...exchange, answer: exchange.answer + event.text, working: null }
}

export function findCardState(message: ChatMessageDto, exchange: Exchange | null): CardState {
  if (!message.isOpen) return 'closed'
  if (!exchange) return 'open'
  return exchange.isAction ? 'closed' : 'waiting'
}

export function useChat({ queriesToRefresh }: Pick<AssistantApp, 'queriesToRefresh'>) {
  const queryClient = useQueryClient()
  const conversations = useConversations()
  const [chosenId, setChosenId] = useState<number | null>()
  const [exchange, setExchange] = useState<Exchange | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const connection = useRef<AbortController>(null)
  const openCardRef = useRef<OpenCard>(null)

  const latestId = conversations.data?.[0]?.id ?? null
  const conversationId = chosenId === undefined ? latestId : chosenId
  const messages = useChatMessages(conversationId)
  const savedMessages = conversationId === null ? [] : (messages.data ?? [])
  const shownMessages = savedMessages.slice(0, exchange?.earlierCount)

  useEffect(() => () => connection.current?.abort(), [])

  async function findConversation() {
    if (conversationId !== null) return conversationId
    const { id } = await api<ConversationDto>('/conversations', { method: 'POST' })
    setChosenId(id)
    return id
  }

  async function readAnswer(path: string, body: object, signal: AbortSignal) {
    const response = await request(path, { method: 'POST', body, signal })
    for await (const event of readEvents<ChatStreamDto>(response.body!)) {
      if (event.type === 'error') throw new ApiError({ error: event.error })
      setExchange((current) => current && applyEvent(current, event))
    }
  }

  async function exchangeWith(question: string, path: string, body: object) {
    if (exchange) return
    const current = new AbortController()
    connection.current = current
    setError(null)
    setExchange({
      question,
      answer: '',
      a2ui: [],
      isAction: path === 'actions',
      working: 'Thinking',
      earlierCount: shownMessages.length,
    })

    let id = conversationId
    try {
      id = await findConversation()
      await readAnswer(`/chat/${id}/${path}`, body, current.signal)
    } catch (problem) {
      if (!current.signal.aborted) setError(problem as Error)
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: messagesKey(id) }),
      queryClient.invalidateQueries({ queryKey: ['conversations'] }),
      ...queriesToRefresh.map((name) => queryClient.invalidateQueries({ queryKey: [name] })),
    ])
    setExchange(null)
  }

  const send = (text: string) => {
    const a2uiRendererDataModel = openCardRef.current?.getRendererDataModel('1.0')
    return exchangeWith(text, 'messages', { text, a2uiRendererDataModel })
  }
  const act = (action: ActionPayload) =>
    exchangeWith(action.userMessage ?? '', 'actions', { version: '1.0', action })

  function startAgain() {
    connection.current?.abort()
    setError(null)
    setChosenId(null)
  }

  return {
    messages: shownMessages,
    isLoading: conversations.isPending || (conversationId !== null && messages.isPending),
    exchange,
    error: error ?? conversations.error ?? messages.error,
    openCardRef,
    send,
    act,
    stop: () => connection.current?.abort(),
    startAgain,
  }
}
