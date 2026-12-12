import type { Transaction } from 'sequelize'
import { Practitioner } from '../models/practitioner.model.ts'

export function findAllPractitioners() {
  return Practitioner.findAll({
    include: ['services', 'workingHours'],
    order: ['id', ['services', 'id', 'ASC'], ['workingHours', 'isoWeekday', 'ASC']],
  })
}

export function findPractitionerById(id: number, transaction?: Transaction) {
  return Practitioner.findByPk(id, { include: ['services', 'workingHours'], transaction })
}
