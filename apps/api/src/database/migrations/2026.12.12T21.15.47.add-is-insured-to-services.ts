import { DataTypes } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = (queryInterface) =>
  queryInterface.addColumn('services', 'is_insured', {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  })

export const down: Migration = (queryInterface) =>
  queryInterface.removeColumn('services', 'is_insured')
