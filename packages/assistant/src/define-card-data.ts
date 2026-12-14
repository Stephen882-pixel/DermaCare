import type { z } from 'zod'

export type CardData = { describe: (value: unknown) => string[] }

type CardDataDefinition<Input extends z.ZodType> = {
  input: Input
  describe: (input: z.infer<Input>) => string
}

// Data that is not usable yet is left out, so a half filled form never blocks a question.
export function defineCardData<Input extends z.ZodType>({
  input,
  describe,
}: CardDataDefinition<Input>): CardData {
  return {
    describe: (value) => {
      const { success, data } = input.safeParse(value)
      return success ? [describe(data)] : []
    },
  }
}
