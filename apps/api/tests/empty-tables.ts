import { sequelize } from '../src/database/sequelize.ts'

const tables = [
  'messages',
  'plan_changes',
  'plans',
  'absences',
  'payments',
  'bill_items',
  'bills',
  'appointments',
  'courses',
  'family_links',
  'patients',
  'activity_log',
]

export async function emptyTables() {
  await sequelize.query(tables.map((table) => `DELETE FROM ${table};`).join('\n'))
}
