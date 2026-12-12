import { z } from 'zod'
import { paymentMethods } from '../models/payment.model.ts'

export const takePaymentDto = z.object({
  method: z.enum(paymentMethods),
  amount: z.int32().positive(),
})

export type TakePaymentDto = z.infer<typeof takePaymentDto>
