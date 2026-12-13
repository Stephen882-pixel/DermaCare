import { DataTypes } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = (queryInterface) =>
  queryInterface.addColumn('chat_events', 'a2ui', {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: [],
  })

export const down: Migration = (queryInterface) =>
  queryInterface.removeColumn('chat_events', 'a2ui')
