import type { ComponentApi } from '@a2ui/web_core'
import { z } from 'zod'

export const paymentRequest = {
  name: 'PaymentRequest',
  schema: z.strictObject({
    paymentRequestId: z
      .number()
      .int()
      .positive()
      .describe(
        'The paymentRequestId that plan_payment_request returned. A number without quotes, such as 12.',
      ),
  }),
} satisfies ComponentApi
