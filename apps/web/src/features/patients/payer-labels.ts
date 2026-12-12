import type { Payer } from '@dermacare/shared'

export const payerLabels: Record<Payer, string> = {
  self: 'No insurance',
  sha: 'SHA',
  private: 'Private insurance',
}
