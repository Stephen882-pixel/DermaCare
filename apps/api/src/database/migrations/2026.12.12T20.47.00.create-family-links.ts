import { DataTypes } from 'sequelize'
import type { Migration } from '../migrator.ts'

const patientReference = {
  type: DataTypes.INTEGER,
  primaryKey: true,
  references: { model: 'patients', key: 'id' },
  onDelete: 'CASCADE',
}

export const up: Migration = (queryInterface) =>
  queryInterface.createTable('family_links', {
    patient_id: patientReference,
    relative_id: patientReference,
    relationship: { type: DataTypes.TEXT, allowNull: false },
  })

export const down: Migration = (queryInterface) => queryInterface.dropTable('family_links')
