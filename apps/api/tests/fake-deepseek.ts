import { createServer, type ServerResponse } from 'node:http'

type Answer = { pieces: string[]; breakAfter?: boolean; waitForever?: boolean } | { status: number }
type SeenRequest = {
  model: string
  stream: boolean
  thinking: object
  messages: { role: string; content: string }[]
}

export const seenRequests: SeenRequest[] = []
let nextAnswer: Answer = { pieces: [] }
let closedEarly = false

export function answerWith(answer: Answer) {
  nextAnswer = answer
  closedEarly = false
}

export const wasClosedEarly = () => closedEarly

function writeChunk(res: ServerResponse, content: string, finishReason: string | null = null) {
  const choices = [{ index: 0, delta: { content }, finish_reason: finishReason }]
  res.write(`data: ${JSON.stringify({ object: 'chat.completion.chunk', choices })}\n\n`)
}

export const fakeDeepSeek = createServer(async (req, res) => {
  let body = ''
  for await (const chunk of req) body += chunk
  seenRequests.push(JSON.parse(body))

  const answer = nextAnswer
  if ('status' in answer) {
    res.writeHead(answer.status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: { message: 'refused' } }))
    return
  }

  res.on('close', () => {
    closedEarly = !res.writableEnded
  })
  res.writeHead(200, { 'Content-Type': 'text/event-stream' })
  for (const piece of answer.pieces) writeChunk(res, piece)
  if (answer.waitForever) return
  if (answer.breakAfter) {
    setTimeout(() => res.destroy(), 50)
    return
  }
  writeChunk(res, '', 'stop')
  res.end('data: [DONE]\n\n')
})
