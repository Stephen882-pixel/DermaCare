import type { Transaction } from 'sequelize'
import { isAssistantWorking } from '../services/assistant-work.ts'
import { announceChange } from '../services/live-changes.ts'
import { Activity, type ActivityAction } from '../models/activity.model.ts'

export async function recordActivity(
  userId: number,
  action: ActivityAction,
  details: object,
  transaction: Transaction,
) {
  const byAssistant = isAssistantWorking()
  await Activity.create({ userId, action, details, byAssistant }, { transaction })
  transaction.afterCommit(() => announceChange(action))
}
