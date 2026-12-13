import type { ChatStreamDto } from '@dermacare/shared'
import createError from 'http-errors'
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions'
import { addAnswer, addQuestion, addToolRound } from '../../conversations/index.ts'
import { readReply, type ToolCall } from './deepseek.ts'
import { writeInstructions } from './instructions.ts'
import { findTool, runTool } from './run-tool.ts'

const maxRounds = 8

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

export async function* answerMessage(
  userId: number,
  conversationId: number,
  question: string,
  signal: AbortSignal,
): Events<void> {
  const history = await addQuestion(userId, conversationId, question)
  const messages = [
    { role: 'system', content: await writeInstructions() },
    ...history,
  ] as ChatCompletionMessageParam[]

  for (let round = 0; round < maxRounds; round++) {
    const { text, toolCalls } = yield* readTurn(conversationId, messages, signal)

    if (toolCalls.length === 0) {
      if (text) await addAnswer(conversationId, text)
      else if (!signal.aborted) break
      return
    }

    const request = { role: 'assistant' as const, content: text || null, tool_calls: toolCalls }
    const results = []
    for (const call of toolCalls) {
      yield { type: 'working', text: findTool(call.function.name)?.working ?? 'Working' }
      results.push(await runTool(call, { userId }))
    }
    await addToolRound(conversationId, request, results)
    messages.push(request, ...results)
  }

  throw createError(503, 'The assistant did not find an answer. Try asking in smaller steps.', {
    expose: true,
  })
}
