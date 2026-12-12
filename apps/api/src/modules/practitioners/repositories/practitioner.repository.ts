import type { Transaction } from 'sequelize'
import { Practitioner } from '../models/practitioner.model.ts'

const details = [
  'services',
  'workingHours',
  { association: 'absences', where: { isConfirmed: true }, required: false },
]

export function findAllPractitioners() {
  return Practitioner.findAll({
    include: details,
    order: ['id', ['services', 'id', 'ASC'], ['workingHours', 'isoWeekday', 'ASC']],
  })
}

export function findPractitionerById(id: number, transaction?: Transaction) {
  return Practitioner.findByPk(id, { include: details, transaction })
}

export async function lockPractitioner(id: number, transaction: Transaction) {
  await Practitioner.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE })
}
