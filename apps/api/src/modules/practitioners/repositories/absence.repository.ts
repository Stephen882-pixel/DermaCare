import type { CreationAttributes, Transaction } from 'sequelize'
import { Absence } from '../models/absence.model.ts'

export function createAbsence(data: CreationAttributes<Absence>, transaction: Transaction) {
  return Absence.create(data, { transaction })
}

export async function setAbsenceConfirmed(
  id: number,
  isConfirmed: boolean,
  transaction: Transaction,
) {
  await Absence.update({ isConfirmed }, { where: { id }, transaction })
}
