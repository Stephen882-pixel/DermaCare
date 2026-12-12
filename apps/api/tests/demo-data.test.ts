import { readdirSync } from 'node:fs'
import request from 'supertest'
import { afterAll, afterEach, describe, expect, test, vi } from 'vitest'
import { app } from '../src/app.ts'
import { sequelize } from '../src/database/sequelize.ts'
import type { AppointmentDto } from '../src/modules/appointments/dtos/appointment.dto.ts'
import type { WaitingPatientDto } from '../src/modules/appointments/dtos/waiting-patient.dto.ts'
import type { BillDto } from '../src/modules/bills/dtos/bill.dto.ts'
import type { CourseSessionDto } from '../src/modules/courses/dtos/course-preview.dto.ts'
import type { MissedBookingDto } from '../src/modules/overview/dtos/overview.dto.ts'
import { Patient } from '../src/modules/patients/index.ts'
import type { PlanDto } from '../src/modules/plans/dtos/plan.dto.ts'
import { addDays, clinicToday } from '../src/shared/clinic-time.ts'
import { at, next } from './clinic-dates.ts'
import { emptyTables } from './empty-tables.ts'
import { logIn } from './log-in.ts'

const otieno = 2
const lilian = 4
const laser = 7

const api = request.agent(app)
const seedersPath = new URL('../src/database/seeders/', import.meta.url)

async function seedPatients() {
  await emptyTables()
  for (const name of ['patients.ts', 'family-links.ts', 'demo-clinic.ts']) {
    const file = readdirSync(seedersPath).find((candidate) => candidate.endsWith(`.${name}`))!
    const { up } = await import(new URL(file, seedersPath).href)
    await up(sequelize.getQueryInterface())
  }
}

afterEach(() => {
  vi.useRealTimers()
})
afterAll(() => sequelize.close())

describe.each([
  ['Monday morning', 1, '09:05'],
  ['Tuesday, just after midnight', 2, '00:05'],
  ['Tuesday', 2, '12:00'],
  ['Wednesday', 3, '13:30'],
  ['Thursday', 4, '10:40'],
  ['Friday evening', 5, '23:55'],
  ['Saturday', 6, '09:50'],
  ['Sunday', 7, '15:00'],
])('the demo data on a %s', (_day, isoWeekday, time) => {
  test('creates every situation of the demo', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(at(next(isoWeekday), time)) })
    api.auth(await logIn(), { type: 'bearer' })
    await seedPatients()
    const today = clinicToday()

    expect(await Patient.count()).toBe(60)
    expect(await Patient.count({ where: { name: 'Mary Wambui' } })).toBe(2)

    const tomorrow = addDays(today, isoWeekday === 6 ? 2 : 1)
    const absence = { from: tomorrow, to: tomorrow, reason: 'sick' }
    const plan: PlanDto = (await api.post(`/api/practitioners/${otieno}/absences`).send(absence))
      .body
    expect(plan.changes).toHaveLength(6)
    expect(plan.changes.every(({ to }) => to)).toBe(true)
    expect(plan.changes.filter((change) => change.onlyWithPractitioner)).toHaveLength(1)

    const waiting: WaitingPatientDto[] = (await api.get('/api/waiting-room')).body
    expect(waiting).toHaveLength(4)
    expect(waiting.filter(({ waitedMinutes }) => waitedMinutes > 25)).toHaveLength(1)

    const unpaid: BillDto[] = (await api.get('/api/bills?unpaid=true')).body
    expect(unpaid.find(({ patient }) => patient.name === 'Daniel Maina')).toMatchObject({
      items: [{ service: { name: 'Mole removal' } }],
      left: 3900,
    })
    const unbilled: AppointmentDto[] = (await api.get('/api/bills/unbilled')).body
    expect(unbilled).toHaveLength(1)

    const wanjiru = await Patient.findOne({ where: { name: 'Wanjiru Njoroge' } })
    const daysToSaturday = isoWeekday === 6 ? 7 : (6 - isoWeekday + 7) % 7
    const preview = await api.post('/api/courses/preview').send({
      patientId: wanjiru!.id,
      practitionerId: lilian,
      serviceId: laser,
      firstSessionAt: at(addDays(today, daysToSaturday), '10:00'),
      sessions: 6,
    })
    const sessions: CourseSessionDto[] = preview.body.sessions
    expect(sessions.map(({ isFree }) => isFree)).toEqual([true, false, true, true, true, true])
    expect(sessions[1].otherTimes).not.toEqual([])

    const overview = await api.get('/api/overview').query({ from: addDays(today, -7), to: today })
    const missed: MissedBookingDto[] = overview.body.missedWithoutNewBooking
    expect(missed.length).toBeGreaterThanOrEqual(3)
  })
})
