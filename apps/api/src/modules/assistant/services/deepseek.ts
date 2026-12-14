import createError from 'http-errors'
import OpenAI, { APIError } from 'openai'
import type {
  ChatCompletionChunk,
  ChatCompletionCreateParamsStreaming,
  ChatCompletionMessageParam,
} from 'openai/resources/chat/completions'
import { config } from '../../../config.ts'
import type { Tool } from '../tools/tool.ts'

const maxAnswerTokens = 2000
const timeoutMs = 60_000

export type ToolCall = {
  id: string
  type: 'function'
  function: { name: string; arguments: string }
}

const problems: Record<number, string> = {
  401: 'The assistant is not set up correctly: its DeepSeek key is not accepted.',
  402: 'The assistant has no DeepSeek credit left.',
  429: 'The assistant is busy. Try again in a moment.',
  503: 'The assistant is busy. Try again in a moment.',
}

function explain(error: unknown) {
  console.error(error)
  const status = error instanceof APIError ? error.status : undefined
  const message = (status && problems[status]) ?? 'The assistant did not answer. Try again.'
  return createError(503, message, { expose: true })
}

function collectToolCall(calls: ToolCall[], piece: ChatCompletionChunk.Choice.Delta.ToolCall) {
  calls[piece.index] ??= { id: '', type: 'function', function: { name: '', arguments: '' } }
  const call = calls[piece.index]
  call.id ||= piece.id ?? ''
  call.function.name ||= piece.function?.name ?? ''
  call.function.arguments += piece.function?.arguments ?? ''
}

export async function* readReply(
  tools: Tool[],
  messages: ChatCompletionMessageParam[],
  signal: AbortSignal,
) {
  if (!config.DEEPSEEK_API_KEY) {
    const message = 'The assistant is not set up yet: DEEPSEEK_API_KEY is missing.'
    throw createError(503, message, { expose: true })
  }

  const client = new OpenAI({
    apiKey: config.DEEPSEEK_API_KEY,
    baseURL: config.DEEPSEEK_BASE_URL,
    timeout: timeoutMs,
    maxRetries: 1,
  })
  const request = {
    model: config.DEEPSEEK_MODEL,
    messages,
    tools: tools.map(({ name, description, parameters }) => ({
      type: 'function',
      function: { name, description, parameters },
    })),
    max_tokens: maxAnswerTokens,
    stream: true,
    thinking: { type: 'disabled' },
  } as ChatCompletionCreateParamsStreaming
  const toolCalls: ToolCall[] = []

  try {
    const chunks = await client.chat.completions.create(request, { signal })
    for await (const chunk of chunks) {
      const delta = chunk.choices[0]?.delta
      delta?.tool_calls?.forEach((piece) => collectToolCall(toolCalls, piece))
      if (delta?.content) yield delta.content
    }
  } catch (error) {
    if (!signal.aborted) throw explain(error)
  }
  return signal.aborted ? [] : toolCalls
}
