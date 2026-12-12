import { DataTypes } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = async (queryInterface) => {
  await queryInterface.addColumn('appointments', 'checked_in_at', { type: DataTypes.DATE })
  await queryInterface.addColumn('appointments', 'called_in_at', { type: DataTypes.DATE })
}

export const down: Migration = async (queryInterface) => {
  await queryInterface.removeColumn('appointments', 'called_in_at')
  await queryInterface.removeColumn('appointments', 'checked_in_at')
}
