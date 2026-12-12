import { DataTypes } from 'sequelize'
import type { Migration } from '../migrator.ts'

export const up: Migration = async (queryInterface) => {
  await queryInterface.createTable('practitioners', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.TEXT, allowNull: false },
    role: { type: DataTypes.TEXT, allowNull: false },
  })

  await queryInterface.createTable('practitioner_services', {
    practitioner_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      references: { model: 'practitioners', key: 'id' },
      onDelete: 'CASCADE',
    },
    service_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      references: { model: 'services', key: 'id' },
      onDelete: 'CASCADE',
    },
  })
}

export const down: Migration = async (queryInterface) => {
  await queryInterface.dropTable('practitioner_services')
  await queryInterface.dropTable('practitioners')
}
