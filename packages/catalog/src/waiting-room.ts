import type { ComponentApi } from '@a2ui/web_core'
import { z } from 'zod'

export const waitingRoom = {
  name: 'WaitingRoom',
  schema: z.strictObject({}),
} satisfies ComponentApi
