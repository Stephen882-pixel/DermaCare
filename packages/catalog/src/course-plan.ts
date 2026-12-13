import type { ComponentApi } from '@a2ui/web_core'
import { z } from 'zod'

export const coursePlan = {
  name: 'CoursePlan',
  schema: z.strictObject({
    coursePlanId: z
      .number()
      .int()
      .positive()
      .describe(
        'The coursePlanId that plan_course or get_course_plan returned. A number without quotes, such as 12.',
      ),
  }),
} satisfies ComponentApi
