import { migrator, seeder } from '../src/database/migrator.ts'
import { sequelize } from '../src/database/sequelize.ts'

export default async function setup() {
  await sequelize.getQueryInterface().dropAllTables()
  await migrator.up()
  await seeder.up()
  await sequelize.close()
}
