import type { CreationAttributes, Transaction } from 'sequelize'
import { PlanChange } from '../models/plan-change.model.ts'
import { Plan } from '../models/plan.model.ts'

const details = [
  'absence',
  {
    association: 'changes',
    include: [
      { association: 'appointment', include: ['patient', 'service'] },
      'fromPractitioner',
      'toPractitioner',
    ],
  },
]

export function findPlanById(id: number, transaction?: Transaction) {
  return Plan.findByPk(id, {
    include: details,
    order: [
      ['changes', 'fromStartsAt', 'ASC'],
      ['changes', 'id', 'ASC'],
    ],
    transaction,
  })
}

export function lockPlan(id: number, transaction: Transaction) {
  return Plan.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE })
}

export async function createPlan(
  data: CreationAttributes<Plan>,
  changes: CreationAttributes<PlanChange>[],
  transaction: Transaction,
) {
  const plan = await Plan.create(data, { transaction })
  await PlanChange.bulkCreate(
    changes.map((change) => ({ ...change, planId: plan.id })),
    { transaction },
  )
  return plan
}

export async function markOutdated(id: number) {
  await Plan.update({ status: 'outdated' }, { where: { id, status: 'open' } })
}
