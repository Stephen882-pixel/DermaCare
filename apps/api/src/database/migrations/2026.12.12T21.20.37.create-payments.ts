import { DataTypes, literal } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = (queryInterface) =>
  queryInterface.createTable('payments', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    bill_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'bills', key: 'id' },
    },
    method: { type: DataTypes.TEXT, allowNull: false },
    amount: { type: DataTypes.INTEGER, allowNull: false },
    reference: { type: DataTypes.TEXT },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
  })

export const down: Migration = (queryInterface) => queryInterface.dropTable('payments')
