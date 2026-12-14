import { cardsToUseOnce, clinicCatalog } from '@dermacare/catalog'
import type { Connector } from './connector.ts'
import { writeInstructions } from './services/instructions.ts'
import { tools } from './tools/index.ts'

export const clinicConnector: Connector = {
  tools,
  writeInstructions,
  cards: {
    catalog: clinicCatalog,
    usedOnce: cardsToUseOnce,
    ids: {
      planId: { page: '/plans/' },
      coursePlanId: { page: '/course-plans/' },
      searchId: {},
      billId: {},
      paymentRequestId: {},
      patientId: {},
      week: {},
      bookingId: {},
    },
  },
}
