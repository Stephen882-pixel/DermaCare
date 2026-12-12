import { DataTypes } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = (queryInterface) =>
  queryInterface.createTable('services', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.TEXT, allowNull: false, unique: true },
    duration_minutes: { type: DataTypes.INTEGER, allowNull: false },
    price: { type: DataTypes.INTEGER, allowNull: false },
    min_gap_days: { type: DataTypes.INTEGER },
  })

export const down: Migration = (queryInterface) => queryInterface.dropTable('services')
