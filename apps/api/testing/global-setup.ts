import { migrator, seeder } from '../src/database/migrator.ts'
import { sequelize } from '../src/database/sequelize.ts'

export default async function setup() {
  await sequelize.getQueryInterface().dropAllTables()
  await sequelize.query('ALTER DATABASE dermacare_test SET synchronous_commit = off')
  await migrator.up()
  await seeder.up()
  await sequelize.close()
}
