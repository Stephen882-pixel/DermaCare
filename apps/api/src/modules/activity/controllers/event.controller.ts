import type { LiveChangeDto } from '@dermacare/shared'
import type { RequestHandler } from 'express'
import { openEventStream } from '../../../shared/event-stream.ts'
import { onChange } from '../services/live-changes.ts'

const keepAliveMs = 25_000

export const streamChanges: RequestHandler = (_req, res) => {
  const send = openEventStream<LiveChangeDto>(res)
  const keepAlive = setInterval(() => res.write(': still here\n\n'), keepAliveMs)
  const stopListening = onChange((area) => send({ area }))

  res.on('close', () => {
    clearInterval(keepAlive)
    stopListening()
  })
}
