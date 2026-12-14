import type { Connector } from '@dermacare/assistant'
import { cardsToUseOnce, clinicCatalog } from '@dermacare/catalog'
import { runAsAssistant } from '../activity/index.ts'
import { cardData } from './actions/card-data.ts'
import { actions } from './actions/index.ts'
import { writeInstructions } from './instructions.ts'
import { tools } from './tools/index.ts'

export const clinicConnector: Connector = {
  tools,
  aroundTools: runAsAssistant,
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
    data: cardData,
  },
  actions,
}
