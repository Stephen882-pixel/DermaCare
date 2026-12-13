import { isHttpError } from 'http-errors'
import { isDeepStrictEqual } from 'node:util'
import { z, ZodError } from 'zod'
import { runAsAssistant } from '../../activity/index.ts'
import { tools } from '../tools/index.ts'
import type { Tool, ToolContext } from '../tools/tool.ts'
import type { ToolCall } from './deepseek.ts'

type Context = ToolContext & { callsBeforeReply: ToolCall[]; usedInThisAnswer: Set<string> }

export const findTool = (name: string) => tools.find((tool) => tool.name === name)

const readArguments = (call: ToolCall) => JSON.parse(call.function.arguments || '{}')

function explain(error: unknown) {
  if (error instanceof SyntaxError) return 'The input is not valid JSON'
  if (error instanceof ZodError) return `The input is not valid: ${z.prettifyError(error)}`
  if (isHttpError(error) && error.expose) return error.message
  console.error(error)
  return 'This did not work because of a technical problem'
}

function wasAskedBefore(tool: Tool, input: unknown, earlierCalls: ToolCall[]) {
  return earlierCalls.some((call) => {
    if (call.function.name !== tool.name) return false
    try {
      return isDeepStrictEqual(tool.readInput(readArguments(call)), input)
    } catch {
      return false
    }
  })
}

async function useOrAskFirst(tool: Tool, rawInput: unknown, context: Context) {
  const { userId, callsBeforeReply } = context

  if (tool.describeFirst) {
    const details = await tool.describeFirst(rawInput)
    if (!wasAskedBefore(tool, tool.readInput(rawInput), callsBeforeReply)) {
      return {
        notDoneYet:
          'Nothing has happened yet. Ask the user for a yes in your answer. After the yes, use this tool again with the same input.',
        details,
      }
    }
  }
  return runAsAssistant(() => tool.run(rawInput, { userId }))
}

async function useTool(call: ToolCall, context: Context) {
  const tool = findTool(call.function.name)
  if (!tool) return { error: `There is no tool called ${call.function.name}` }

  const rawInput = readArguments(call)
  const onceFor = tool.onceFor && `${tool.name} ${tool.onceFor(rawInput)}`
  if (onceFor && context.usedInThisAnswer.has(onceFor)) {
    return { error: 'Only one at a time. Finish the first one with the user before the next.' }
  }

  const result = await useOrAskFirst(tool, rawInput, context)
  if (onceFor) context.usedInThisAnswer.add(onceFor)
  return result
}

export async function runTool(call: ToolCall, context: Context) {
  const result = await useTool(call, context).catch((error) => ({ error: explain(error) }))
  return { role: 'tool' as const, tool_call_id: call.id, content: JSON.stringify(result) }
}
