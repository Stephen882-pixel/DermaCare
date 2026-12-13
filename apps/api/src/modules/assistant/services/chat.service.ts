import type { StreamPart } from '@a2ui/agent'
import type { AgentToRendererMessage } from '@dermacare/catalog'
import type { ChatStreamDto } from '@dermacare/shared'
import createError from 'http-errors'
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions'
import { addAnswer, addQuestion, addToolRound } from '../../conversations/index.ts'
import { cardInstructions, openCardStream } from './cards.ts'
import { readReply, type ToolCall } from './deepseek.ts'
import { writeInstructions } from './instructions.ts'
import { findPathsInCards, findPathsInResults } from './plan-paths.ts'
import { findTool, runTool } from './run-tool.ts'

const maxRounds = 8

type Events<Result> = AsyncGenerator<ChatStreamDto, Result>
type Answer = { written: string; text: string; a2ui: AgentToRendererMessage[] }

function* show(
  parts: StreamPart[],
  answer: Answer,
  knownPaths: string[],
): Generator<ChatStreamDto> {
  for (const part of parts) {
    if (part.type === 'text') {
      answer.text += part.text
      yield { type: 'text', text: part.text }
    }
    if (part.type === 'a2ui') {
      const unknownPath = findPathsInCards(part.a2ui).find((path) => !knownPaths.includes(path))
      if (unknownPath) {
        console.error(`A card was left out: no tool returned ${unknownPath}`)
        continue
      }
      answer.a2ui.push(...part.a2ui)
      yield { type: 'a2ui', messages: part.a2ui }
    }
    if (part.type === 'error') console.error(`A card was left out: ${part.error.message}`)
  }
}

async function* readTurn(
  conversationId: number,
  messages: ChatCompletionMessageParam[],
  signal: AbortSignal,
): Events<{ answer: Answer; toolCalls: ToolCall[] }> {
  const reply = readReply(messages, signal)
  const cards = openCardStream()
  const knownPaths = findPathsInResults(messages)
  const answer: Answer = { written: '', text: '', a2ui: [] }
  let isComplete = false

  try {
    for (;;) {
      const { done, value } = await reply.next()
      if (done) {
        yield* show(cards.close(), answer, knownPaths)
        isComplete = true
        return { answer, toolCalls: value }
      }
      answer.written += value
      yield* show(cards.feed(value), answer, knownPaths)
    }
  } finally {
    if (!isComplete && answer.written) await addAnswer(conversationId, answer)
  }
}

function writeLinks(planPaths: string[], a2ui: AgentToRendererMessage[]) {
  const shownPaths = findPathsInCards(a2ui)
  return [...new Set(planPaths)]
    .filter((path) => !shownPaths.includes(path))
    .map((path) => `\n\n${path}`)
    .join('')
}

function findCallsBeforeReply(history: ChatCompletionMessageParam[]): ToolCall[] {
  const earlier = history.slice(0, -1)
  const start = earlier.findLastIndex(({ role }) => role === 'user')
  return earlier
    .slice(start)
    .flatMap((message) => ('tool_calls' in message ? (message.tool_calls as ToolCall[]) : []))
}

export async function* answerMessage(
  userId: number,
  conversationId: number,
  question: string,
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
    { role: 'system', content: `${await writeInstructions()}\n\n${cardInstructions}` },
    ...history,
  ]

  const planPaths: string[] = []

  for (let round = 0; round < maxRounds; round++) {
    const { answer, toolCalls } = yield* readTurn(conversationId, messages, signal)

    if (toolCalls.length === 0) {
      if (signal.aborted && !answer.written) return
      const links = writeLinks(planPaths, answer.a2ui)
      if (!answer.text.trim() && answer.a2ui.length === 0 && !links) break

      if (links) yield { type: 'text', text: links }
      await addAnswer(conversationId, { ...answer, text: answer.text + links })
      return
    }

    const request = {
      role: 'assistant' as const,
      content: answer.written || null,
      tool_calls: toolCalls,
    }
    const results = []
    for (const call of toolCalls) {
      yield { type: 'working', text: findTool(call.function.name)?.working ?? 'Working' }
      const result = await runTool(call, toolContext)
      results.push(result)
    }
    await addToolRound(conversationId, request, results)
    messages.push(request, ...results)
    planPaths.push(...findPathsInResults(results))
  }

  throw createError(503, 'The assistant did not find an answer. Try asking in smaller steps.', {
    expose: true,
  })
}
