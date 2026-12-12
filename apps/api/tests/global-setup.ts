import { migrator } from '../src/database/migrator.ts'
import { sequelize } from '../src/database/sequelize.ts'

export default async function setup() {
  await migrator.up()
  await sequelize.close()
}
