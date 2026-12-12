import { randomBytes } from 'node:crypto'

type MobileMoney = {
  charge: (phone: string, amount: number) => Promise<string>
}

const simulatedMpesa: MobileMoney = {
  charge: async () => `SIM${randomBytes(4).toString('hex').toUpperCase()}`,
}

export const mpesa = simulatedMpesa
