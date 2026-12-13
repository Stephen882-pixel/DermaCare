import { isHttpError } from 'http-errors'
import { z, ZodError } from 'zod'
import { tools } from '../tools/index.ts'
import type { ToolContext } from '../tools/tool.ts'
import type { ToolCall } from './deepseek.ts'

export const findTool = (name: string) => tools.find((tool) => tool.name === name)

function explain(error: unknown) {
  if (error instanceof SyntaxError) return 'The input is not valid JSON'
  if (error instanceof ZodError) return `The input is not valid: ${z.prettifyError(error)}`
  if (isHttpError(error) && error.expose) return error.message
  console.error(error)
  return 'This did not work because of a technical problem'
}

export async function runTool({ id, function: call }: ToolCall, context: ToolContext) {
  let result: object
  try {
    const tool = findTool(call.name)
    result = tool
      ? await tool.run(JSON.parse(call.arguments || '{}'), context)
      : { error: `There is no tool called ${call.name}` }
  } catch (error) {
    result = { error: explain(error) }
  }
  return { role: 'tool' as const, tool_call_id: id, content: JSON.stringify(result) }
}
