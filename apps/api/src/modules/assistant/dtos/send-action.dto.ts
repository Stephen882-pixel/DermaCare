import { z } from 'zod'
import { futureTime } from '../../../shared/dtos/future-time.dto.ts'

export const sendActionDto = z.object({
  version: z.literal('1.0'),
  action: z.object({
    name: z.literal('choose_time'),
    context: z.object({
      searchId: z.int32().positive(),
      practitionerId: z.int32().positive(),
      startsAt: futureTime,
    }),
  }),
})

export type SendActionDto = z.infer<typeof sendActionDto>
