import { DataTypes, literal } from 'sequelize'
import type { Migration } from '../migrator.ts'

const reference = (model: string) => ({
  type: DataTypes.INTEGER,
  allowNull: false,
  references: { model, key: 'id' },
})

export const up: Migration = async (queryInterface) => {
  await queryInterface.createTable('appointments', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    patient_id: reference('patients'),
    practitioner_id: reference('practitioners'),
    service_id: reference('services'),
    starts_at: { type: DataTypes.DATE, allowNull: false },
    ends_at: { type: DataTypes.DATE, allowNull: false },
    status: { type: DataTypes.TEXT, allowNull: false },
    only_with_practitioner: { type: DataTypes.BOOLEAN, allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') },
  })

  await queryInterface.sequelize.query(`
    CREATE EXTENSION IF NOT EXISTS btree_gist;

    ALTER TABLE appointments
      ADD CONSTRAINT appointments_ends_after_start CHECK (ends_at > starts_at),
      ADD CONSTRAINT appointments_practitioner_overlap
        EXCLUDE USING gist (practitioner_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
        WHERE (status NOT IN ('cancelled', 'missed')),
      ADD CONSTRAINT appointments_patient_overlap
        EXCLUDE USING gist (patient_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
        WHERE (status NOT IN ('cancelled', 'missed'));
  `)
}

export const down: Migration = (queryInterface) => queryInterface.dropTable('appointments')
