import { sequelize } from '../src/database/sequelize.ts'

const tables = [
  'slot_searches',
  'chat_events',
  'conversations',
  'messages',
  'plan_changes',
  'plans',
  'absences',
  'payment_requests',
  'payments',
  'bill_items',
  'bills',
  'appointments',
  'course_plans',
  'courses',
  'family_links',
  'patients',
  'activity_log',
]

export async function emptyTables() {
  await sequelize.query(tables.map((table) => `DELETE FROM ${table};`).join('\n'))
}
