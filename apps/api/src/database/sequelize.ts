import { Sequelize } from 'sequelize'
import { config } from '../config.ts'

export const sequelize = new Sequelize(config.DATABASE_URL, {
  logging: false,
  define: { underscored: true },
})
