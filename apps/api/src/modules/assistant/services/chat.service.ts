import type { AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatStreamDto } from '@dermacare/shared'
import createError from 'http-errors'
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions'
import { addAnswer, addQuestion, addToolRound, type Question } from '../../conversations/index.ts'
import type { Connector } from '../connector.ts'
import { createCards } from './cards.ts'
import { readReply, type ToolCall } from './deepseek.ts'
import { runTool } from './run-tool.ts'

const maxRounds = 8

type Assistant = Omit<Connector, 'cards'> & { cards: ReturnType<typeof createCards> }
type Events<Result> = AsyncGenerator<ChatStreamDto, Result>
type Answer = {
  written: string
  text: string
  a2ui: AgentToRendererMessage[]
  problem?: string
}

async function* readTurn(
  { tools, cards }: Assistant,
  conversationId: number,
  messages: ChatCompletionMessageParam[],
  signal: AbortSignal,
): Events<{ answer: Answer; toolCalls: ToolCall[] }> {
  const reply = readReply(tools, messages, signal)
  const reader = cards.createReader(cards.findInResults(messages))
  const answer: Answer = { written: '', text: '', a2ui: [] }
  let isComplete = false

  try {
    for (;;) {
      const { done, value } = await reply.next()
      if (!done) answer.written += value
      const { text, a2ui, problem } = done ? reader.end() : reader.read(value)

      answer.text += text
      answer.a2ui.push(...a2ui)
      answer.problem ??= problem
      if (text) yield { type: 'text', text }
      if (a2ui.length > 0) yield { type: 'a2ui', messages: a2ui }
      if (done) {
        isComplete = true
        return { answer, toolCalls: value }
      }
    }
  } finally {
    if (!isComplete && answer.written) await addAnswer(conversationId, answer)
  }
}

async function* correctCard(
  { tools, cards }: Assistant,
  messages: ChatCompletionMessageParam[],
  answer: Answer,
  signal: AbortSignal,
): Events<void> {
  console.warn(`A card was wrong: ${answer.problem}`)
  const correction = `The app could not show your card. ${answer.problem} Nothing of it is on the screen, so write the whole card again as a new one, without update=true. Start with <a2ui> and end with </a2ui>. Between them comes surface(...), then the data if the card has any, then root. Write no other text. If no tool returned the id for it, write nothing.`
  const reply = readReply(
    tools,
    [
      ...messages,
      { role: 'assistant', content: answer.written },
      { role: 'user', content: correction },
    ],
    signal,
  )
  const reader = cards.createReader(cards.findInResults(messages))
  let written = ''
  answer.written = answer.text

  try {
    for await (const piece of reply) {
      written += piece
      answer.a2ui.push(...reader.read(piece).a2ui)
    }
    answer.a2ui.push(...reader.end().a2ui)
  } catch {
    return
  }
  if (answer.a2ui.length === 0) return
  answer.written += written
  yield { type: 'a2ui', messages: answer.a2ui }
}

function findCallsBeforeReply(history: ChatCompletionMessageParam[]): ToolCall[] {
  const earlier = history.slice(0, -1)
  const start = earlier.findLastIndex(({ role }) => role === 'user')
  return earlier
    .slice(start)
    .flatMap((message) => ('tool_calls' in message ? (message.tool_calls as ToolCall[]) : []))
}

async function* answerMessage(
  assistant: Assistant,
  userId: number,
  conversationId: number,
  question: Question,
  signal: AbortSignal,
): Events<void> {
  const history = (await addQuestion(
    userId,
    conversationId,
    question,
  )) as ChatCompletionMessageParam[]
  const toolContext = {
    userId,
    callsBeforeReply: findCallsBeforeReply(history),
    usedInThisAnswer: new Set<string>(),
  }
  const messages: ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: `${await assistant.writeInstructions()}\n\n${assistant.cards.instructions}`,
    },
    ...history,
  ]

  const returnedIds: string[] = []

  for (let round = 0; round < maxRounds; round++) {
    const { answer, toolCalls } = yield* readTurn(assistant, conversationId, messages, signal)

    if (toolCalls.length === 0) {
      if (signal.aborted && !answer.written) return
      if (answer.problem && answer.a2ui.length === 0)
        yield* correctCard(assistant, messages, answer, signal)
      const links = assistant.cards.writeLinks(returnedIds, answer.a2ui)
      if (!answer.text.trim() && answer.a2ui.length === 0 && !links) break

      if (links) yield { type: 'text', text: links }
      await addAnswer(conversationId, {
        written: answer.written || links,
        text: answer.text + links,
        a2ui: answer.a2ui,
      })
      return
    }

    const request = {
      role: 'assistant' as const,
      content: answer.written || null,
      tool_calls: toolCalls,
    }
    const results = []
    let closesCards = false
    for (const call of toolCalls) {
      const tool = assistant.tools.find(({ name }) => name === call.function.name)
      yield { type: 'working', text: tool?.working ?? 'Working' }
      const result = await runTool(tool, call, toolContext)
      results.push(result)
      if (tool?.closesCards && !('error' in JSON.parse(result.content))) closesCards = true
    }
    await addToolRound(conversationId, request, results, closesCards)
    messages.push(request, ...results)
    returnedIds.push(...assistant.cards.findInResults(results))
  }

  throw createError(503, 'The assistant did not find an answer. Try asking in smaller steps.', {
    expose: true,
  })
}

export function createAssistant(connector: Connector) {
  const assistant = { ...connector, cards: createCards(connector.cards) }
  return {
    answer: (userId: number, conversationId: number, question: Question, signal: AbortSignal) =>
      answerMessage(assistant, userId, conversationId, question, signal),
  }
}
