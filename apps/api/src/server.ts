import { app } from './app.ts'
import { config } from './config.ts'
import { sequelize } from './database/sequelize.ts'

await sequelize.authenticate()

app.listen(config.PORT, (error) => {
  if (error) throw error
  console.log(`API listening on http://localhost:${config.PORT}`)
})
