import { DataTypes } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = async (queryInterface) => {
  await queryInterface.addColumn('plans', 'approved_by', {
    type: DataTypes.INTEGER,
    references: { model: 'users', key: 'id' },
  })
  await queryInterface.addColumn('plans', 'approved_at', { type: DataTypes.DATE })
}

export const down: Migration = async (queryInterface) => {
  await queryInterface.removeColumn('plans', 'approved_at')
  await queryInterface.removeColumn('plans', 'approved_by')
}
