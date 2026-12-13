import type { CreationAttributes, Transaction } from 'sequelize'
import { CoursePlan } from '../models/course-plan.model.ts'

export function createCoursePlan(data: CreationAttributes<CoursePlan>, transaction: Transaction) {
  return CoursePlan.create(data, { transaction })
}

export function findCoursePlanById(id: number) {
  return CoursePlan.findByPk(id, { include: ['patient', 'practitioner', 'service'] })
}

export function lockCoursePlan(id: number, transaction: Transaction) {
  return CoursePlan.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE })
}
