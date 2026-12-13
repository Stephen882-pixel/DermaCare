import type { Response } from 'express'

export function openEventStream<Event>(res: Response) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' })
  res.write(': connected\n\n')
  return (event: Event) => res.write(`data: ${JSON.stringify(event)}\n\n`)
}
