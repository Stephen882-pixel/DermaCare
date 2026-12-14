import type { z } from 'zod'

// What the user sees in the chat, and what the model reads.
type Description = { shown: string; written: string }

export type Action = { describe: (context: unknown) => Promise<Description> }

type ActionDefinition<Input extends z.ZodType> = {
  input: Input
  describe: (input: z.infer<Input>) => Promise<Description>
}

export function defineAction<Input extends z.ZodType>({
  input,
  describe,
}: ActionDefinition<Input>): Action {
  return { describe: async (context) => describe(input.parse(context)) }
}
