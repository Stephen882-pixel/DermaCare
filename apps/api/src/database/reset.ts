import { config } from '../config.ts'
import { migrator, seeder } from './migrator.ts'
import { sequelize } from './sequelize.ts'

const { hostname } = new URL(config.DATABASE_URL)
if (!['localhost', '127.0.0.1'].includes(hostname)) {
  throw new Error('db:reset deletes everything, so it only works on a local database')
}

await sequelize.getQueryInterface().dropAllTables()
await migrator.up()
await seeder.up()
await sequelize.close()
