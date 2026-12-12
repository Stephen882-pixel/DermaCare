import { DataTypes } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = (queryInterface) =>
  queryInterface.createTable('absences', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    practitioner_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'practitioners', key: 'id' },
    },
    from_date: { type: DataTypes.DATEONLY, allowNull: false },
    to_date: { type: DataTypes.DATEONLY, allowNull: false },
    reason: { type: DataTypes.TEXT, allowNull: false },
    is_confirmed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  })

export const down: Migration = (queryInterface) => queryInterface.dropTable('absences')
