import { DataTypes } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = (queryInterface) =>
  queryInterface.createTable('working_hours', {
    practitioner_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      references: { model: 'practitioners', key: 'id' },
      onDelete: 'CASCADE',
    },
    iso_weekday: { type: DataTypes.INTEGER, primaryKey: true },
    starts_at: { type: DataTypes.TIME, allowNull: false },
    ends_at: { type: DataTypes.TIME, allowNull: false },
  })

export const down: Migration = (queryInterface) => queryInterface.dropTable('working_hours')
