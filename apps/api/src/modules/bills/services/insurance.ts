import type { Payer } from '@dermacare/shared'

const inventedPercentages: Record<Payer, number> = { self: 0, sha: 60, private: 80 }

export function getInsuranceShare(payer: Payer, price: number) {
  return Math.round((price * inventedPercentages[payer]) / 100)
}
