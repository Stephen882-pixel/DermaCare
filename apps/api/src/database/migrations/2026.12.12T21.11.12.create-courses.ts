import { DataTypes, literal } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = async (queryInterface) => {
  await queryInterface.createTable('courses', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    patient_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'patients', key: 'id' },
    },
    service_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'services', key: 'id' },
    },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
  })

  await queryInterface.addColumn('appointments', 'course_id', {
    type: DataTypes.INTEGER,
    references: { model: 'courses', key: 'id' },
  })
}

export const down: Migration = async (queryInterface) => {
  await queryInterface.removeColumn('appointments', 'course_id')
  await queryInterface.dropTable('courses')
}
