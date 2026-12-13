import type { LiveChangeDto } from '@dermacare/shared'
import type { RequestHandler } from 'express'
import { onChange } from '../services/live-changes.ts'

const keepAliveMs = 25_000

export const streamChanges: RequestHandler = (_req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' })
  res.write(': connected\n\n')

  const keepAlive = setInterval(() => res.write(': still here\n\n'), keepAliveMs)
  const stopListening = onChange((area) => {
    const change: LiveChangeDto = { area }
    res.write(`data: ${JSON.stringify(change)}\n\n`)
  })

  res.on('close', () => {
    clearInterval(keepAlive)
    stopListening()
  })
}
