import { QueryTypes } from 'sequelize'
import { afterAll, expect, test } from 'vitest'
import { sequelize } from '../src/database/sequelize.ts'

afterAll(() => sequelize.close())

test('tests run against the test database', async () => {
  const rows = await sequelize.query('SELECT current_database() AS name', {
    type: QueryTypes.SELECT,
  })

  expect(rows).toEqual([{ name: 'dermacare_test' }])
})
