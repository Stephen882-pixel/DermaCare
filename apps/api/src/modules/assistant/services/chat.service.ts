import createError from 'http-errors'
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions'
import { addAnswer, addQuestion } from '../../conversations/index.ts'
import { readAnswer } from './deepseek.ts'
import { writeInstructions } from './instructions.ts'

export async function* answerMessage(
  userId: number,
  conversationId: number,
  text: string,
  signal: AbortSignal,
) {
  const history = (await addQuestion(userId, conversationId, text)) as ChatCompletionMessageParam[]
  let answer = ''

  try {
    for await (const piece of readAnswer(
      [{ role: 'system', content: writeInstructions() }, ...history],
      signal,
    )) {
      answer += piece
      yield piece
    }
  } finally {
    if (answer) await addAnswer(conversationId, answer)
  }

  if (!answer && !signal.aborted) {
    throw createError(503, 'The assistant did not answer. Try again.', { expose: true })
  }
}
