import request from 'supertest'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import type { PractitionerDto } from '../src/modules/practitioners/dtos/practitioner.dto.ts'
import { logIn } from './log-in.ts'

afterAll(() => sequelize.close())

describe('GET /api/practitioners', () => {
  let practitioners: PractitionerDto[]

  const find = (name: string) => practitioners.find((practitioner) => practitioner.name === name)!

  beforeAll(async () => {
    const response = await request(app)
      .get('/api/practitioners')
      .auth(await logIn(), {
        type: 'bearer',
      })
    practitioners = response.body
  })

  test('needs a token', async () => {
    const response = await request(app).get('/api/practitioners')

    expect(response.status).toBe(401)
  })

  test('lists everyone with only the services they do', () => {
    const services = practitioners.map(({ name, services }) => [name, services.map((s) => s.name)])

    expect(services).toEqual([
      ['Dr. Njeri Kamau', ['New patient consultation', 'Review']],
      ['Dr. Samuel Otieno', ['New patient consultation', 'Review']],
      [
        'Dr. Farida Hassan',
        ['New patient consultation', 'Skin biopsy', 'Mole removal', 'Cyst removal', 'Wound check'],
      ],
      ['Lilian Chebet', ['Laser session', 'Chemical peel']],
    ])
  })

  test('gives the details of a service', () => {
    expect(find('Lilian Chebet').services[0]).toEqual({
      id: expect.any(Number),
      name: 'Laser session',
      durationMinutes: 45,
      price: 8000,
      minGapDays: 28,
      isInsured: false,
    })
  })

  test('gives the working hours per weekday', () => {
    expect(find('Dr. Samuel Otieno').workingHours).toEqual([
      { isoWeekday: 1, startsAt: '08:00', endsAt: '17:00' },
      { isoWeekday: 2, startsAt: '08:00', endsAt: '17:00' },
      { isoWeekday: 3, startsAt: '08:00', endsAt: '12:30' },
      { isoWeekday: 4, startsAt: '08:00', endsAt: '17:00' },
      { isoWeekday: 5, startsAt: '08:00', endsAt: '17:00' },
      { isoWeekday: 6, startsAt: '09:00', endsAt: '14:00' },
    ])
  })
})
