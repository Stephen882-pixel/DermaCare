import type { PaymentMethod } from '@dermacare/shared'

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  cash: 'cash',
  card: 'card',
  mpesa: 'M-Pesa',
}
