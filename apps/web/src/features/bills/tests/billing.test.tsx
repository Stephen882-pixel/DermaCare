import type { AppointmentDto, BillDto, BillItemDto, PractitionerDto } from '@dermacare/shared'
import { cleanup, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setSession } from '../../../shared/session.ts'
import { openApp } from '../../../../testing/open-app.tsx'

const moleRemoval = { id: 4, name: 'Mole removal' }
const woundCheck = { id: 6, name: 'Wound check' }
const hassan = { id: 3, name: 'Dr. Farida Hassan' }
const daniel = { id: 2, name: 'Daniel Maina', phone: '+254700000002' }
const firstItem: BillItemDto = { id: 1, service: moleRemoval, price: 12000, insurancePays: 7200 }
const secondItem: BillItemDto = { id: 2, service: woundCheck, price: 1500, insurancePays: 900 }

const bill = (changes: Partial<BillDto> = {}): BillDto => ({
  id: 9,
  appointmentId: 5,
  createdAt: '2026-12-11T08:00:00.000Z',
  patient: daniel,
  visit: { startsAt: '2026-12-11T05:30:00.000Z', practitioner: hassan, service: moleRemoval },
  payer: 'sha',
  items: [firstItem],
  payments: [
    {
      id: 1,
      method: 'cash',
      amount: 900,
      reference: null,
      paidAt: '2026-12-11T08:00:00.000Z',
    },
  ],
  total: 12000,
  insurancePays: 7200,
  patientPays: 4800,
  paid: 900,
  left: 3900,
  ...changes,
})
const withTwoItems = () =>
  bill({ items: [firstItem, secondItem], total: 13500, insurancePays: 8100, left: 4500 })
const grace = bill({ id: 10, patient: { ...daniel, id: 8, name: 'Grace Mwangi' }, left: 2000 })

const visit: AppointmentDto = {
  id: 5,
  courseId: null,
  startsAt: '2026-12-11T05:30:00.000Z',
  endsAt: '2026-12-11T06:15:00.000Z',
  status: 'to_pay',
  onlyWithPractitioner: false,
  checkedInAt: null,
  calledInAt: null,
  patient: daniel,
  practitioner: hassan,
  service: moleRemoval,
}
const practitioner: PractitionerDto = {
  ...hassan,
  role: 'Dermatologist',
  services: [
    { ...woundCheck, durationMinutes: 15, price: 1500, minGapDays: null, isInsured: true },
  ],
  workingHours: [],
  absences: [],
}

let current: BillDto
let unbilled: AppointmentDto[]
let sent: string[]

const rowsOf = async (title: string) =>
  within(await screen.findByRole('region', { name: title }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent)
const summary = () =>
  within(screen.getByRole('region', { name: 'What is left to pay' }))
    .getAllByRole('definition')
    .map((item) => item.textContent)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-14T10:00:00+03:00') })
  setSession({ token: 'a-token', user: { id: 1, name: 'Wambui Kariuki', email: 'w@x.example' } })
  current = bill()
  unbilled = []
  sent = []
  vi.stubGlobal('fetch', async (path: string, { method, body }: RequestInit) => {
    if (method !== 'GET') sent.push(`${method} ${path} ${body ?? ''}`.trim())
    if (method === 'DELETE') current = bill()
    if (path === '/api/bills/9/payments') {
      const payment = JSON.parse(String(body))
      if (payment.amount > current.left) {
        return Response.json({ error: 'Only KES 3,900 is left to pay' }, { status: 409 })
      }
      const reference = payment.method === 'mpesa' ? 'SIM123' : null
      const paidAt = '2026-12-14T07:00:00.000Z'
      current = bill({
        payments: [...current.payments, { id: 2, ...payment, reference, paidAt }],
        left: current.left - payment.amount,
      })
    }
    if (path === '/api/bills/9/items') current = withTwoItems()
    if (path === '/api/practitioners') return Response.json([practitioner])
    if (path === '/api/bills/unbilled') return Response.json(unbilled)
    if (path === '/api/bills?unpaid=true') return Response.json([current, grace])
    if (path.startsWith('/api/bills')) return Response.json(current)
    return Response.json([])
  })
})
afterEach(() => {
  cleanup()
  setSession(null)
  vi.useRealTimers()
})

test('lists unpaid bills, and hides "not billed yet" when there is nothing', async () => {
  openApp('/billing')

  expect(await rowsOf('Unpaid bills')).toEqual([
    'Daniel MainaMole removalKES 3,9003 days',
    'Grace MwangiMole removalKES 2,0003 days',
  ])
  expect(screen.queryByText('Not billed yet')).toBeNull()
})

test('makes a bill for a finished visit and opens it', async () => {
  unbilled = [visit]
  openApp('/billing')
  await userEvent.click(await screen.findByRole('button', { name: 'Make a bill for Daniel Maina' }))

  expect(await screen.findByRole('heading', { name: 'Bill for Daniel Maina' })).toBeDefined()
  expect(sent).toEqual(['POST /api/bills {"appointmentId":5}'])
})

test('shows the items, what insurance pays and what is left', async () => {
  openApp('/billing/9')

  expect(await rowsOf('Items')).toEqual(['Mole removal12,0007,200', 'Total12,0007,200'])
  expect(screen.getByText('Mole removal with Dr. Farida Hassan, 11 Dec at 08:30')).toBeDefined()
  expect(summary()).toEqual(['KES 12,000', '− KES 7,200', '− KES 900', 'KES 3,900'])
  expect(screen.getByText('Paid on 11 Dec, cash')).toBeDefined()
  expect(screen.getByText('What insurance pays is invented for this demo.')).toBeDefined()
  expect(await rowsOf('Other unpaid bills')).toEqual(['Grace MwangiMole removalKES 2,0003 days'])
})

test('adds an item, and can only remove one while another is left', async () => {
  openApp('/billing/9')
  await userEvent.click(await screen.findByRole('button', { name: 'Add item' }))
  expect(screen.queryByRole('button', { name: 'Remove Mole removal' })).toBeNull()

  const dialog = within(screen.getByRole('dialog', { name: 'Add an item' }))
  await dialog.findByRole('option', { name: 'Wound check, KES 1,500' })
  await userEvent.selectOptions(dialog.getByLabelText('Service'), '6')
  await userEvent.click(dialog.getByRole('button', { name: 'Add to the bill' }))

  await userEvent.click(await screen.findByRole('button', { name: 'Remove Wound check' }))
  await vi.waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Remove Wound check' })).toBeNull(),
  )
  expect(sent).toEqual(['POST /api/bills/9/items {"serviceId":6}', 'DELETE /api/bills/9/items/2'])
})

test('a paid bill cannot be changed', async () => {
  current = bill({ items: [firstItem, secondItem], left: 0 })
  openApp('/billing/9')

  expect(await screen.findByText('Paid')).toBeDefined()
  expect(screen.queryByRole('button', { name: 'Add item' })).toBeNull()
  expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull()
})

test('takes a payment in parts until nothing is left', async () => {
  openApp('/billing/9')
  const amount = await screen.findByLabelText<HTMLInputElement>('Amount, KES')
  expect(amount.value).toBe('3900')
  await userEvent.clear(amount)
  await userEvent.type(amount, '1000')
  await userEvent.click(screen.getByRole('button', { name: 'Take payment' }))

  expect((await screen.findByRole('status')).textContent).toBe('KES 1,000 received, cash.')
  await vi.waitFor(() =>
    expect(screen.getByLabelText<HTMLInputElement>('Amount, KES').value).toBe('2900'),
  )

  await userEvent.click(screen.getByRole('button', { name: 'M-Pesa' }))
  expect(screen.getByText(/goes to \+254 700 000 002/)).toBeDefined()
  await userEvent.click(screen.getByRole('button', { name: 'Send payment request' }))

  expect(await screen.findByText('Everything is paid')).toBeDefined()
  expect(screen.getByText('Paid on 14 Dec, M-Pesa SIM123')).toBeDefined()
  expect(summary().at(-1)).toBe('KES 0')
  expect(screen.queryByLabelText('Amount, KES')).toBeNull()
  expect(sent).toEqual([
    'POST /api/bills/9/payments {"method":"cash","amount":1000}',
    'POST /api/bills/9/payments {"method":"mpesa","amount":2900}',
  ])
})

test('explains why a payment is refused, and keeps the amount', async () => {
  openApp('/billing/9')
  const amount = await screen.findByLabelText<HTMLInputElement>('Amount, KES')
  await userEvent.clear(amount)
  await userEvent.type(amount, '5000')
  await userEvent.click(screen.getByRole('button', { name: 'Take payment' }))

  expect((await screen.findByRole('alert')).textContent).toBe('Only KES 3,900 is left to pay')
  expect(amount.value).toBe('5000')
})
