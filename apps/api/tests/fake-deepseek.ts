import { createServer, type ServerResponse } from 'node:http'

type Call = { name: string; input: object | string }
type Answer =
  | { pieces?: string[]; calls?: Call[]; breakAfter?: boolean; waitForever?: boolean }
  | { status: number }
type SeenRequest = {
  model: string
  stream: boolean
  thinking: object
  messages: { role: string; content: string; tool_call_id?: string; tool_calls?: object[] }[]
  tools: { function: { name: string; parameters: object } }[]
}

export const seenRequests: SeenRequest[] = []
let nextAnswers: Answer[] = []
let closedEarly = false

export function answerWith(...answers: Answer[]) {
  nextAnswers = answers
  closedEarly = false
}

export const wasClosedEarly = () => closedEarly

function writeChunk(res: ServerResponse, content: string, finishReason: string | null = null) {
  const choices = [{ index: 0, delta: { content }, finish_reason: finishReason }]
  res.write(`data: ${JSON.stringify({ object: 'chat.completion.chunk', choices })}\n\n`)
}

function writeCall(res: ServerResponse, { name, input }: Call, index: number) {
  const text = typeof input === 'string' ? input : JSON.stringify(input)
  const half = Math.ceil(text.length / 2)
  const first = { index, id: `call_${index}`, type: 'function' }
  const pieces = [
    { ...first, function: { name, arguments: text.slice(0, half) } },
    { index, function: { arguments: text.slice(half) } },
  ]
  for (const piece of pieces) {
    const choices = [{ index: 0, delta: { tool_calls: [piece] }, finish_reason: null }]
    res.write(`data: ${JSON.stringify({ object: 'chat.completion.chunk', choices })}\n\n`)
  }
}

export const fakeDeepSeek = createServer(async (req, res) => {
  let body = ''
  for await (const chunk of req) body += chunk
  seenRequests.push(JSON.parse(body))

  const answer = nextAnswers.length > 1 ? nextAnswers.shift()! : nextAnswers[0]
  if ('status' in answer) {
    res.writeHead(answer.status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: { message: 'refused' } }))
    return
  }

  res.on('close', () => {
    closedEarly = !res.writableEnded
  })
  res.writeHead(200, { 'Content-Type': 'text/event-stream' })
  for (const piece of answer.pieces ?? []) writeChunk(res, piece)
  answer.calls?.forEach((call, index) => writeCall(res, call, index))
  if (answer.waitForever) return
  if (answer.breakAfter) {
    setTimeout(() => res.destroy(), 50)
    return
  }
  writeChunk(res, '', 'stop')
  res.end('data: [DONE]\n\n')
})
