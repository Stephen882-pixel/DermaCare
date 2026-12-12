import { Op } from 'sequelize'
import type { Migration } from '../migrator.ts'

const patients = [
  {
    name: 'Wanjiru Njoroge',
    phone: '+254700000001',
    date_of_birth: '1994-03-18',
    payer: 'self',
    notes: 'Prefers Saturdays',
  },
  { name: 'Daniel Maina', phone: '+254700000002', date_of_birth: '1981-07-02', payer: 'sha' },
  {
    name: 'Achieng Odhiambo',
    phone: '+254700000003',
    date_of_birth: '1988-11-25',
    payer: 'private',
  },
  { name: 'Brian Odhiambo', phone: '+254700000003', date_of_birth: '2016-05-09', payer: 'private' },
  { name: 'Mary Wambui', phone: '+254700000004', date_of_birth: '1975-01-30', payer: 'sha' },
  { name: 'Mary Wambui', phone: '+254700000005', date_of_birth: '1999-09-14', payer: 'self' },
]

export const up: Migration = async (queryInterface) => {
  await queryInterface.bulkInsert(
    'patients',
    patients.map((patient) => ({ notes: '', ...patient })),
  )
}

export const down: Migration = async (queryInterface) => {
  const phones = patients.map(({ phone }) => phone)
  await queryInterface.bulkDelete('patients', { phone: { [Op.in]: phones } })
}
