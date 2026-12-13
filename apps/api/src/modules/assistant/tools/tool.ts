import { z } from 'zod'

export type ToolContext = { userId: number }

export type Tool = {
  name: string
  description: string
  working: string
  parameters: object
  run: (input: unknown, context: ToolContext) => Promise<object>
}

type ToolDefinition<Input extends z.ZodType> = Omit<Tool, 'parameters' | 'run'> & {
  input: Input
  run: (input: z.infer<Input>, context: ToolContext) => Promise<object>
}

export function defineTool<Input extends z.ZodType>(definition: ToolDefinition<Input>): Tool {
  const { input, run, ...rest } = definition

  return {
    ...rest,
    parameters: z.toJSONSchema(input, {
      io: 'input',
      override: ({ jsonSchema }) => {
        delete jsonSchema.pattern
      },
    }),
    run: async (rawInput, context) => run(input.parse(rawInput), context),
  }
}
