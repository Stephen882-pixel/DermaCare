import { defineTool } from '@dermacare/assistant'
import { z } from 'zod'
import { formatPhone } from '@dermacare/shared'
import { getBill, listBills, listUnbilledVisits, preparePaymentRequest } from '../../bills/index.ts'
import { describeBill, describeBooking } from './describe.ts'

const maxBills = 40

export const getBillDetails = defineTool({
  name: 'get_bill',
  description: 'Get one bill: its items, what insurance pays, every payment and what is left.',
  working: 'Opening the bill',
  input: z.object({ billId: z.int().positive() }),
  run: async ({ billId }) => describeBill(await getBill(billId)),
})

export const listUnpaidBills = defineTool({
  name: 'list_unpaid_bills',
  description: 'List all bills that still have something left to pay, newest first, with the sum.',
  working: 'Looking at the unpaid bills',
  input: z.object({}),
  run: async () => {
    const bills = await listBills({ unpaid: true })
    return {
      found: bills.length,
      leftToPayTogetherKes: bills.reduce((sum, { left }) => sum + left, 0),
      bills: bills.slice(0, maxBills).map(describeBill),
    }
  },
})

export const planPaymentRequest = defineTool({
  name: 'plan_payment_request',
  description:
    'Prepare a request to a patient to pay a bill by M-Pesa. It asks for nothing yet: the user sends it with the button on the card. Without an amount it is for everything that is left to pay.',
  working: 'Preparing the payment request',
  input: z.object({
    billId: z.int().positive(),
    amountKes: z
      .int()
      .positive()
      .optional()
      .describe('Only when the user named an amount, or a part such as half'),
  }),
  onceFor: () => 'anyone',
  run: async ({ billId, amountKes }, { userId }) => {
    const { id, patient, amount, left } = await preparePaymentRequest(userId, billId, amountKes)
    return {
      paymentRequestId: id,
      status: 'prepared, nothing was sent or paid yet',
      patient: patient.name,
      phone: formatPhone(patient.phone),
      amountKes: amount,
      leftToPayAfterwardsKes: left - amount,
    }
  },
})

export const findUnbilled = defineTool({
  name: 'find_unbilled',
  description: 'List the visits that are finished but do not have a bill yet.',
  working: 'Looking for visits without a bill',
  input: z.object({}),
  run: async () => ({ visits: (await listUnbilledVisits()).map(describeBooking) }),
})
