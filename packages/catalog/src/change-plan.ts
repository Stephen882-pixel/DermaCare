import type { ComponentApi } from '@a2ui/web_core'
import { z } from 'zod'

export const changePlan = {
  name: 'ChangePlan',
  schema: z.strictObject({
    planId: z
      .number()
      .int()
      .positive()
      .describe(
        'The planId that plan_absence, plan_move or get_plan returned. A number without quotes, such as 12.',
      ),
  }),
} satisfies ComponentApi
