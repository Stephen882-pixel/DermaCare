import { z } from 'zod'
import { getBill, listBills, listUnbilledVisits } from '../../bills/index.ts'
import { describeBill, describeBooking } from './describe.ts'
import { defineTool } from './tool.ts'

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

export const findUnbilled = defineTool({
  name: 'find_unbilled',
  description: 'List the visits that are finished but do not have a bill yet.',
  working: 'Looking for visits without a bill',
  input: z.object({}),
  run: async () => ({ visits: (await listUnbilledVisits()).map(describeBooking) }),
})
