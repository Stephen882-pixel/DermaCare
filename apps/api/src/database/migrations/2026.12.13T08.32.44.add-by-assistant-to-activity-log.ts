import { DataTypes } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = (queryInterface) =>
  queryInterface.addColumn('activity_log', 'by_assistant', {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  })

export const down: Migration = (queryInterface) =>
  queryInterface.removeColumn('activity_log', 'by_assistant')
