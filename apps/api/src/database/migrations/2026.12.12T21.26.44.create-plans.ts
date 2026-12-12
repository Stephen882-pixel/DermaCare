import { DataTypes, literal } from 'sequelize'
import type { Migration } from '../migrator.ts'

const reference = (model: string) => ({
  type: DataTypes.INTEGER,
  allowNull: false,
  references: { model, key: 'id' },
})

export const up: Migration = async (queryInterface) => {
  await queryInterface.createTable('plans', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    kind: { type: DataTypes.TEXT, allowNull: false },
    status: { type: DataTypes.TEXT, allowNull: false },
    absence_id: { ...reference('absences'), allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
  })

  await queryInterface.createTable('plan_changes', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    plan_id: reference('plans'),
    appointment_id: reference('appointments'),
    from_practitioner_id: reference('practitioners'),
    from_starts_at: { type: DataTypes.DATE, allowNull: false },
    to_practitioner_id: { ...reference('practitioners'), allowNull: true },
    to_starts_at: { type: DataTypes.DATE },
    reason: { type: DataTypes.TEXT, allowNull: false },
  })
}

export const down: Migration = async (queryInterface) => {
  await queryInterface.dropTable('plan_changes')
  await queryInterface.dropTable('plans')
}
