import { DataTypes } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = (queryInterface) =>
  queryInterface.addColumn('chat_events', 'closes_cards', {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  })

export const down: Migration = (queryInterface) =>
  queryInterface.removeColumn('chat_events', 'closes_cards')
