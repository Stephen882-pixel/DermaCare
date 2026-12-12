import { hash } from 'bcryptjs'
import type { Migration } from '../migrator.ts'

const email = 'wambui@dermacare.example'

export const up: Migration = async (queryInterface) => {
  await queryInterface.bulkInsert('users', [
    { name: 'Wambui Kariuki', email, password_hash: await hash('dermacare-demo', 10) },
  ])
}

export const down: Migration = async (queryInterface) => {
  await queryInterface.bulkDelete('users', { email })
}
