import request from 'supertest'
import { app } from '../src/app.ts'

export async function logIn(): Promise<string> {
  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'wambui@dermacare.example', password: 'dermacare-demo' })

  return response.body.token
}
