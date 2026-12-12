import request from 'supertest'
import { expect, test } from 'vitest'
import { app } from '../src/app.ts'

test('GET /health reports that the API is up', async () => {
  const response = await request(app).get('/health')

  expect(response.status).toBe(200)
  expect(response.body).toEqual({ status: 'ok' })
})
