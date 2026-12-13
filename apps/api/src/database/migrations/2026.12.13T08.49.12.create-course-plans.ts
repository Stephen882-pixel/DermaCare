import { DataTypes, literal } from 'sequelize'
import type { Migration } from '../migrator.ts'

const reference = (model: string) => ({
  type: DataTypes.INTEGER,
  allowNull: false,
  references: { model, key: 'id' },
})

export const up: Migration = (queryInterface) =>
  queryInterface.createTable('course_plans', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    patient_id: reference('patients'),
    practitioner_id: reference('practitioners'),
    service_id: reference('services'),
    first_session_at: { type: DataTypes.DATE, allowNull: false },
    sessions: { type: DataTypes.INTEGER, allowNull: false },
    gap_weeks: { type: DataTypes.INTEGER, allowNull: false },
    course_id: { ...reference('courses'), allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
  })

export const down: Migration = (queryInterface) => queryInterface.dropTable('course_plans')
