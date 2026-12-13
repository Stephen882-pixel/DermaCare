import type { ComponentApi } from '@a2ui/web_core'
import { z } from 'zod'

export const weekChart = {
  name: 'WeekChart',
  schema: z.strictObject({
    week: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .describe('The week that get_overview returned: its Monday in quotes, such as "2026-12-07".'),
  }),
} satisfies ComponentApi
