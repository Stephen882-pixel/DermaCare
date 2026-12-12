import type { Payer } from '@dermacare/shared'

export const payerLabels: Record<Payer, string> = {
  self: 'Pays without insurance',
  sha: 'SHA',
  private: 'Private insurance',
}
