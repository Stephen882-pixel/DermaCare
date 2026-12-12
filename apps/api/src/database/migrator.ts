import type { QueryInterface } from 'sequelize'
import { SequelizeStorage, Umzug } from 'umzug'
import { sequelize } from './sequelize.ts'

export type Migration = (queryInterface: QueryInterface) => Promise<void>

function createRunner(folder: string, modelName: string) {
  return new Umzug({
    migrations: {
      glob: [`${folder}/*.ts`, { cwd: import.meta.dirname }],
      resolve: ({ name, path, context }) => ({
        name,
        up: async () => (await import(path!)).up(context),
        down: async () => (await import(path!)).down(context),
      }),
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize, modelName }),
    logger: console,
  })
}

export const migrator = createRunner('migrations', 'SequelizeMeta')
export const seeder = createRunner('seeders', 'SequelizeSeed')
