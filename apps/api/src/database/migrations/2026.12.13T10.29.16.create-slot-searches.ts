import { DataTypes, literal } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = (queryInterface) =>
  queryInterface.createTable('slot_searches', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    search: { type: DataTypes.JSONB, allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
  })

export const down: Migration = (queryInterface) => queryInterface.dropTable('slot_searches')
