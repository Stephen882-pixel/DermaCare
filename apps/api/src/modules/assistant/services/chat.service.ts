import type { ChatStreamDto } from '@dermacare/shared'
import createError from 'http-errors'
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions'
import { addAnswer, addQuestion, addToolRound } from '../../conversations/index.ts'
import { readReply, type ToolCall } from './deepseek.ts'
import { writeInstructions } from './instructions.ts'
import { findTool, runTool } from './run-tool.ts'

const maxRounds = 8

const linkTo: Record<string, string> = { planId: '/plans/', coursePlanId: '/course-plans/' }

function findPlanPaths(result: object) {
  return Object.entries(result).flatMap(([key, id]) => (key in linkTo ? linkTo[key] + id : []))
}

type Events<Result> = AsyncGenerator<ChatStreamDto, Result>

async function* readTurn(
  conversationId: number,
  messages: ChatCompletionMessageParam[],
  signal: AbortSignal,
): Events<{ text: string; toolCalls: ToolCall[] }> {
  const reply = readReply(messages, signal)
  let text = ''
  let isComplete = false

  try {
    for (;;) {
      const { done, value } = await reply.next()
      if (done) {
        isComplete = true
        return { text, toolCalls: value }
      }
      text += value
      yield { type: 'text', text: value }
    }
  } finally {
    if (!isComplete && text) await addAnswer(conversationId, text)
  }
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
    { role: 'system', content: await writeInstructions() },
    ...history,
  ]

  const planPaths = new Set<string>()

  for (let round = 0; round < maxRounds; round++) {
    const { text, toolCalls } = yield* readTurn(conversationId, messages, signal)

    if (toolCalls.length === 0) {
      if (!text) {
        if (signal.aborted) return
        break
      }
      const links = [...planPaths].map((path) => `\n\n${path}`).join('')
      if (links) yield { type: 'text', text: links }
      await addAnswer(conversationId, text, text + links)
      return
    }

    const request = { role: 'assistant' as const, content: text || null, tool_calls: toolCalls }
    const results = []
    for (const call of toolCalls) {
      yield { type: 'working', text: findTool(call.function.name)?.working ?? 'Working' }
      const result = await runTool(call, toolContext)
      results.push(result)
      findPlanPaths(JSON.parse(result.content)).forEach((path) => planPaths.add(path))
    }
    await addToolRound(conversationId, request, results)
    messages.push(request, ...results)
  }

  throw createError(503, 'The assistant did not find an answer. Try asking in smaller steps.', {
    expose: true,
  })
}
