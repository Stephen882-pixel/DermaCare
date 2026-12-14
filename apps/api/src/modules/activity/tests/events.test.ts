import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { app } from '../../../app.ts'
import { sequelize } from '../../../database/sequelize.ts'
import { emptyTables } from '../../../../testing/empty-tables.ts'
import { logIn } from '../../../../testing/log-in.ts'

const server = app.listen(0)
const url = `http://localhost:${(server.address() as AddressInfo).port}/api`
let headers: Record<string, string>

const registerPatient = (phone: string) =>
  fetch(`${url}/patients`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Wanjiru Njoroge',
      phone,
      dateOfBirth: '1994-03-18',
      payer: 'self',
    }),
  })

beforeAll(async () => {
  headers = { Authorization: `Bearer ${await logIn()}` }
})
beforeEach(emptyTables)
afterAll(async () => {
  server.close()
  await sequelize.close()
})

test('GET /api/events says what changed, and only after it is saved', async () => {
  const connection = new AbortController()
  const response = await fetch(`${url}/events`, { headers, signal: connection.signal })
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader()

  expect(response.headers.get('content-type')).toBe('text/event-stream')
  expect((await reader.read()).value).toBe(': connected\n\n')

  expect((await registerPatient('wrong')).status).toBe(400)
  expect((await registerPatient('0700 000 001')).status).toBe(201)
  expect((await reader.read()).value).toBe('data: {"area":"patient"}\n\n')
  connection.abort()
})

test('GET /api/events needs a token', async () => {
  expect((await fetch(`${url}/events`)).status).toBe(401)
})
