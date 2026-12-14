import { createAssistant, type Connector, type Question } from '@dermacare/assistant'
import type { ChatStreamDto } from '@dermacare/shared'
import type { RequestHandler, Response } from 'express'
import { isHttpError } from 'http-errors'
import { config } from '../../../config.ts'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { openEventStream } from '../../../shared/event-stream.ts'
import * as conversations from '../../conversations/index.ts'

export function createChatController(connector: Connector) {
  const assistant = createAssistant({
    connector,
    store: conversations,
    model: {
      apiKey: config.DEEPSEEK_API_KEY,
      baseURL: config.DEEPSEEK_BASE_URL,
      model: config.DEEPSEEK_MODEL,
    },
  })

  async function streamAnswer(res: Response, conversationId: number, question: Question) {
    const connection = new AbortController()
    res.on('close', () => connection.abort())

    const events = assistant.answer(res.locals.userId, conversationId, question, connection.signal)
    const first = await events.next()
    const send = openEventStream<ChatStreamDto>(res)

    try {
      if (!first.done) send(first.value)
      for await (const event of events) send(event)
      send({ type: 'done' })
    } catch (error) {
      if (!isHttpError(error)) console.error(error)
      const message = isHttpError(error) && error.expose ? error.message : 'Something went wrong'
      send({ type: 'error', error: message })
    }
    res.end()
  }

  const sendMessage: RequestHandler = async (req, res) => {
    const { id } = idParamDto.parse(req.params)
    await streamAnswer(res, id, assistant.readMessage(req.body))
  }

  const sendAction: RequestHandler = async (req, res) => {
    const { id } = idParamDto.parse(req.params)
    await streamAnswer(res, id, await assistant.readAction(req.body))
  }

  return { sendMessage, sendAction }
}
