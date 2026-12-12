import { migrator } from './migrator.ts'
import { sequelize } from './sequelize.ts'

const succeeded = await migrator.runAsCLI()
await sequelize.close()

if (!succeeded) process.exitCode = 1
