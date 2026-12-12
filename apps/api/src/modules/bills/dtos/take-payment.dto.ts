import { z } from 'zod'
import { paymentMethods } from '@dermacare/shared'

const amountMessage = 'Enter an amount in whole shillings'

export const takePaymentDto = z.object({
  method: z.enum(paymentMethods, 'Choose how the patient pays'),
  amount: z.int32(amountMessage).positive(amountMessage),
})

export type TakePaymentDto = z.infer<typeof takePaymentDto>
