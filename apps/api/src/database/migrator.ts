import { join } from 'node:path'
import type { QueryInterface } from 'sequelize'
import { SequelizeStorage, Umzug } from 'umzug'
import { sequelize } from './sequelize.ts'

export type Migration = (queryInterface: QueryInterface) => Promise<void>

const template = `import type { Migration } from '../migrator.ts'

export const up: Migration = async (queryInterface) => {}

export const down: Migration = async (queryInterface) => {}
`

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
    create: {
      folder: join(import.meta.dirname, folder),
      template: (path) => [[path, template]],
    },
    logger: console,
  })
}

export const migrator = createRunner('migrations', 'SequelizeMeta')
export const seeder = createRunner('seeders', 'SequelizeSeed')
