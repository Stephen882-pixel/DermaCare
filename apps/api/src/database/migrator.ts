import type { QueryInterface } from 'sequelize'
import { SequelizeStorage, Umzug } from 'umzug'
import { sequelize } from './sequelize.ts'

export type Migration = (queryInterface: QueryInterface) => Promise<void>

export const migrator = new Umzug({
  migrations: {
    glob: ['migrations/*.ts', { cwd: import.meta.dirname }],
    resolve: ({ name, path, context }) => ({
      name,
      up: async () => (await import(path!)).up(context),
      down: async () => (await import(path!)).down(context),
    }),
  },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
})
