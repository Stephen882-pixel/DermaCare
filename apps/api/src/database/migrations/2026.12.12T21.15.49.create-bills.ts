import { DataTypes, literal } from 'sequelize'
import type { Migration } from '../migrator.ts'

const reference = (model: string) => ({
  type: DataTypes.INTEGER,
  allowNull: false,
  references: { model, key: 'id' },
})

export const up: Migration = async (queryInterface) => {
  await queryInterface.createTable('bills', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    patient_id: reference('patients'),
    appointment_id: { ...reference('appointments'), unique: true },
    payer: { type: DataTypes.TEXT, allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
  })

  await queryInterface.createTable('bill_items', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    bill_id: reference('bills'),
    service_id: reference('services'),
    price: { type: DataTypes.INTEGER, allowNull: false },
  })
}

export const down: Migration = async (queryInterface) => {
  await queryInterface.dropTable('bill_items')
  await queryInterface.dropTable('bills')
}
