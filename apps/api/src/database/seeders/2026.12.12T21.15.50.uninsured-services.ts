import type { Migration } from '../migrator.ts'

const uninsured = { name: ['Laser session', 'Chemical peel'] }

export const up: Migration = async (queryInterface) => {
  await queryInterface.bulkUpdate('services', { is_insured: false }, uninsured)
}

export const down: Migration = async (queryInterface) => {
  await queryInterface.bulkUpdate('services', { is_insured: true }, uninsured)
}
