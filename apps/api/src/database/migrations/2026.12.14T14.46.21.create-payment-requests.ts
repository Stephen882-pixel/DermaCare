import { DataTypes, literal } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = (queryInterface) =>
  queryInterface.createTable('payment_requests', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    bill_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'bills', key: 'id' },
    },
    amount: { type: DataTypes.INTEGER, allowNull: false },
    payment_id: { type: DataTypes.INTEGER, references: { model: 'payments', key: 'id' } },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
  })

export const down: Migration = (queryInterface) => queryInterface.dropTable('payment_requests')
