import type { ChatStreamDto } from '@dermacare/shared'
import type { RequestHandler } from 'express'
import { isHttpError } from 'http-errors'
import { idParamDto } from '../../../shared/dtos/id-param.dto.ts'
import { openEventStream } from '../../../shared/event-stream.ts'
import { sendMessageDto } from '../dtos/send-message.dto.ts'
import { answerMessage } from '../services/chat.service.ts'

export const sendMessage: RequestHandler = async (req, res) => {
  const { id } = idParamDto.parse(req.params)
  const { text } = sendMessageDto.parse(req.body)

  const connection = new AbortController()
  res.on('close', () => connection.abort())

  const pieces = answerMessage(res.locals.userId, id, text, connection.signal)
  const first = await pieces.next()
  const send = openEventStream<ChatStreamDto>(res)

  try {
    if (!first.done) send({ type: 'text', text: first.value })
    for await (const piece of pieces) send({ type: 'text', text: piece })
    send({ type: 'done' })
  } catch (error) {
    if (!isHttpError(error)) console.error(error)
    const message = isHttpError(error) && error.expose ? error.message : 'Something went wrong'
    send({ type: 'error', error: message })
  }
  res.end()
}
