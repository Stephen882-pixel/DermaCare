import { z } from 'zod'

export type ToolContext = { userId: number }

export type Tool = {
  name: string
  description: string
  working: string
  parameters: object
  readInput: (rawInput: unknown) => unknown
  run: (input: unknown, context: ToolContext) => Promise<object>
  closesCards?: boolean
  describeFirst?: (input: unknown) => Promise<object>
  onceFor?: (input: unknown) => string
}

type ToolDefinition<Input extends z.ZodType> = {
  name: string
  description: string
  working: string
  input: Input
  run: (input: z.infer<Input>, context: ToolContext) => Promise<object>
  closesCards?: boolean
  describeFirst?: (input: z.infer<Input>) => Promise<object>
  onceFor?: (input: z.infer<Input>) => string
}

export function defineTool<Input extends z.ZodType>(definition: ToolDefinition<Input>): Tool {
  const { input, run, describeFirst, onceFor, ...rest } = definition

  return {
    ...rest,
    parameters: z.toJSONSchema(input, {
      io: 'input',
      override: ({ jsonSchema }) => {
        delete jsonSchema.pattern
      },
    }),
    readInput: (rawInput) => input.parse(rawInput),
    run: async (rawInput, context) => run(input.parse(rawInput), context),
    ...(onceFor && { onceFor: (rawInput) => onceFor(input.parse(rawInput)) }),
    ...(describeFirst && {
      describeFirst: async (rawInput) => describeFirst(input.parse(rawInput)),
    }),
  }
}
