import jwt from 'jsonwebtoken'
import request from 'supertest'
import { afterAll, describe, expect, test } from 'vitest'
import { app } from '../../../app.ts'
import { config } from '../../../config.ts'
import { sequelize } from '../../../database/sequelize.ts'

const credentials = { email: 'wambui@dermacare.example', password: 'dermacare-demo' }

const login = (body: object) => request(app).post('/api/auth/login').send(body)

afterAll(() => sequelize.close())

describe('POST /api/auth/login', () => {
  test('returns a token and only the public user fields', async () => {
    const response = await login({ ...credentials, email: ' Wambui@DermaCare.example ' })

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      token: expect.any(String),
      user: { id: expect.any(Number), name: 'Wambui Kariuki', email: credentials.email },
    })
  })

  test.each([
    ['a wrong password', { ...credentials, password: 'wrong' }],
    ['an unknown email', { ...credentials, email: 'nobody@dermacare.example' }],
  ])('gives the same answer for %s', async (_case, body) => {
    const response = await login(body)

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: 'Wrong email or password' })
  })

  test('names the fields that are not valid', async () => {
    const response = await login({ email: 'wambui' })

    expect(response.status).toBe(400)
    expect(Object.keys(response.body.fields)).toEqual(['email', 'password'])
  })

  test('refuses malformed JSON', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .type('application/json')
      .send('{"email":')

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: expect.any(String) })
  })
})

describe('the rest of the API', () => {
  const getWithToken = (token: string) =>
    request(app).get('/api/unknown').set('Authorization', `Bearer ${token}`)

  test('needs a token', async () => {
    const response = await request(app).get('/api/unknown')

    expect(response.status).toBe(401)
  })

  test('accepts the token from login', async () => {
    const { body } = await login(credentials)
    const response = await getWithToken(body.token)

    expect(response.status).toBe(404)
  })

  test.each([
    ['forged', jwt.sign({}, 'another-secret', { subject: '1' })],
    ['expired', jwt.sign({}, config.JWT_SECRET, { subject: '1', expiresIn: -1 })],
  ])('refuses a token that is %s', async (_case, token) => {
    const response = await getWithToken(token)

    expect(response.status).toBe(401)
  })
})
