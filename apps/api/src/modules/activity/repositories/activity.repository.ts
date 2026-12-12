import type { Transaction } from 'sequelize'
import { announceChange } from '../services/live-changes.ts'
import { Activity, type ActivityAction } from '../models/activity.model.ts'

export async function recordActivity(
  userId: number,
  action: ActivityAction,
  details: object,
  transaction: Transaction,
) {
  await Activity.create({ userId, action, details }, { transaction })
  transaction.afterCommit(() => announceChange(action))
}
