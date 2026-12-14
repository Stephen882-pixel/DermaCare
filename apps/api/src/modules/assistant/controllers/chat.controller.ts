import type { ChatStreamDto } from '@dermacare/shared'
import type { RequestHandler, Response } from 'express'
import { isHttpError } from 'http-errors'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { openEventStream } from '../../../shared/event-stream.ts'
import type { Question } from '../../conversations/index.ts'
import type { Connector } from '../connector.ts'
import { sendActionDto } from '../dtos/send-action.dto.ts'
import { sendMessageDto } from '../dtos/send-message.dto.ts'
import { createAssistant } from '../services/chat.service.ts'
import { describeAction, describeMessage } from '../services/describe-question.ts'

export function createChatController(connector: Connector) {
  const assistant = createAssistant(connector)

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
    const message = sendMessageDto.parse(req.body)
    await streamAnswer(res, id, describeMessage(connector, message))
  }

  const sendAction: RequestHandler = async (req, res) => {
    const { id } = idParamDto.parse(req.params)
    const message = sendActionDto.parse(req.body)
    await streamAnswer(res, id, await describeAction(connector, message))
  }

  return { sendMessage, sendAction }
}
