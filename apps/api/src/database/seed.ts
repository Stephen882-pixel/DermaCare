import { seeder } from './migrator.ts'
import { sequelize } from './sequelize.ts'

const succeeded = await seeder.runAsCLI()
await sequelize.close()

if (!succeeded) process.exitCode = 1
