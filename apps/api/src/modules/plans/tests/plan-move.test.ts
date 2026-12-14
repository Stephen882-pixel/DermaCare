import { addDays, addMinutes } from '@dermacare/shared'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { app } from '../../../app.ts'
import { sequelize } from '../../../database/sequelize.ts'
import { Appointment } from '../../appointments/models/appointment.model.ts'
import { tools } from '../../assistant/tools/index.ts'
import { Message } from '../../messages/models/message.model.ts'
import { Patient } from '../../patients/index.ts'
import { Plan } from '../models/plan.model.ts'
import { at, next } from '../../../../testing/clinic-dates.ts'
import { emptyTables } from '../../../../testing/empty-tables.ts'
import { logIn } from '../../../../testing/log-in.ts'

const kamau = 1
const otieno = 2
const review = 2
const monday = next(1)
const tuesday = addDays(monday, 1)

const api = request.agent(app)
let wanjiru: Appointment
let daniel: Appointment

async function book(name: string, time: string, onlyWithPractitioner = false) {
  const patient = await Patient.create({
    name,
    phone: '+254700000001',
    dateOfBirth: '1990-01-01',
    payer: 'self',
  })
  const startsAt = new Date(at(monday, time))
  return Appointment.create({
    patientId: patient.id,
    practitionerId: kamau,
    serviceId: review,
    startsAt,
    endsAt: addMinutes(startsAt, 15),
    onlyWithPractitioner,
  })
}

type Move = { bookingId: number; practitionerId?: number; date: string; time: string }
async function plan(...moves: Move[]) {
  const tool = tools.find(({ name }) => name === 'plan_move')!
  return (await tool.run({ moves }, { userId: 1 })) as { planId: number }
}
const act = (planId: number, action: string) => api.post(`/api/plans/${planId}/${action}`)

beforeAll(async () => {
  api.auth(await logIn(), { type: 'bearer' })
})
beforeEach(async () => {
  await emptyTables()
  wanjiru = await book('Wanjiru Njoroge', '10:00')
  daniel = await book('Daniel Maina', '11:00', true)
})
afterAll(() => sequelize.close())

test('moves nobody before the plan is approved, and can be undone', async () => {
  const result = await plan({ bookingId: wanjiru.id, date: tuesday, time: '09:30' })
  expect(result).toMatchObject({
    status: 'waiting for approval, nothing has changed yet',
    changes: [
      {
        from: `Mon ${monday} 10:00 with Dr. Njeri Kamau`,
        to: `Tue ${tuesday} 09:30 with Dr. Njeri Kamau`,
      },
    ],
  })
  expect(result).not.toHaveProperty('away')
  expect((await wanjiru.reload()).startsAt).toEqual(new Date(at(monday, '10:00')))

  const { body } = await act(result.planId, 'approve')
  expect(body).toMatchObject({ kind: 'move', status: 'done', absence: null })
  expect((await wanjiru.reload()).startsAt).toEqual(new Date(at(tuesday, '09:30')))
  expect(await Message.count()).toBe(1)

  expect((await act(result.planId, 'undo')).body.status).toBe('undone')
  expect((await wanjiru.reload()).startsAt).toEqual(new Date(at(monday, '10:00')))
})

test('can move a booking a little, over its own old time, and to someone else', async () => {
  const later = new Date(at(monday, '10:00'))
  await wanjiru.update({ serviceId: 1, endsAt: addMinutes(later, 30) })
  await plan({ bookingId: wanjiru.id, date: monday, time: '10:15' })
  const result = await plan({
    bookingId: wanjiru.id,
    practitionerId: otieno,
    date: monday,
    time: '10:00',
  })

  await act(result.planId, 'approve')
  expect((await wanjiru.reload()).practitionerId).toBe(otieno)
})

test('refuses a move that is not possible, and saves no plan', async () => {
  const move = { bookingId: wanjiru.id, date: monday, time: '10:00' }
  await expect(plan(move)).rejects.toThrow('already has this time')
  await expect(plan({ ...move, time: '11:00' })).rejects.toThrow('it is not a free time')
  await expect(plan({ ...move, time: '21:00' })).rejects.toThrow('it is not a free time')
  await expect(plan({ ...move, date: '2020-01-06' })).rejects.toThrow('it is not a free time')
  await expect(plan({ ...move, bookingId: daniel.id, practitionerId: otieno })).rejects.toThrow(
    'Daniel Maina only wants to see Dr. Njeri Kamau',
  )
  await expect(plan({ ...move, time: '14:00' }, { ...move, time: '15:00' })).rejects.toThrow(
    'Give each booking only once',
  )

  await wanjiru.update({ status: 'cancelled' })
  await expect(plan({ ...move, time: '14:00' })).rejects.toThrow('can no longer be moved')
  expect(await Plan.count()).toBe(0)
})

test('never gives two patients in one plan the same time', async () => {
  const place = { date: tuesday, time: '09:30' }
  await expect(
    plan({ bookingId: wanjiru.id, ...place }, { bookingId: daniel.id, ...place }),
  ).rejects.toThrow('Daniel Maina cannot be moved')
})

test('refuses to carry out a plan when the new time was taken in the meantime', async () => {
  const { planId } = await plan({ bookingId: wanjiru.id, date: tuesday, time: '09:30' })
  await daniel.update({
    startsAt: new Date(at(tuesday, '09:30')),
    endsAt: new Date(at(tuesday, '09:45')),
  })

  const response = await act(planId, 'approve')
  expect(response.status).toBe(409)
  expect(response.body.error).toContain('Wanjiru Njoroge')
  expect((await wanjiru.reload()).startsAt).toEqual(new Date(at(monday, '10:00')))
})
