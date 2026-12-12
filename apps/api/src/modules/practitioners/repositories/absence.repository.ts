import type { CreationAttributes, Transaction } from 'sequelize'
import { Absence } from '../models/absence.model.ts'

export function createAbsence(data: CreationAttributes<Absence>, transaction: Transaction) {
  return Absence.create(data, { transaction })
}
