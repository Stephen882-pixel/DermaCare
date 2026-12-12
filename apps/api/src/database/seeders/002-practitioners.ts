import type { Migration } from '../migrator.ts'

const services = [
  { id: 1, name: 'New patient consultation', duration_minutes: 30, price: 3500 },
  { id: 2, name: 'Review', duration_minutes: 15, price: 2000 },
  { id: 3, name: 'Skin biopsy', duration_minutes: 45, price: 9000 },
  { id: 4, name: 'Mole removal', duration_minutes: 45, price: 12000 },
  { id: 5, name: 'Cyst removal', duration_minutes: 60, price: 15000 },
  { id: 6, name: 'Wound check', duration_minutes: 15, price: 1500 },
  { id: 7, name: 'Laser session', duration_minutes: 45, price: 8000, min_gap_days: 28 },
  { id: 8, name: 'Chemical peel', duration_minutes: 45, price: 6500, min_gap_days: 21 },
]

const practitioners = [
  { id: 1, name: 'Dr. Njeri Kamau', role: 'Dermatologist', serviceIds: [1, 2] },
  { id: 2, name: 'Dr. Samuel Otieno', role: 'Dermatologist', serviceIds: [1, 2] },
  {
    id: 3,
    name: 'Dr. Farida Hassan',
    role: 'Dermatologist, skin surgery',
    serviceIds: [1, 3, 4, 5, 6],
  },
  { id: 4, name: 'Lilian Chebet', role: 'Skin therapist', serviceIds: [7, 8] },
]

const clinicHours = [
  ...[1, 2, 3, 4, 5].map((day) => ({ iso_weekday: day, starts_at: '08:00', ends_at: '17:00' })),
  { iso_weekday: 6, starts_at: '09:00', ends_at: '14:00' },
]

const otienoId = 2
const wednesday = 3

export const up: Migration = async (queryInterface) => {
  await queryInterface.bulkInsert('services', services)
  await queryInterface.bulkInsert(
    'practitioners',
    practitioners.map(({ id, name, role }) => ({ id, name, role })),
  )
  await queryInterface.bulkInsert(
    'practitioner_services',
    practitioners.flatMap(({ id, serviceIds }) =>
      serviceIds.map((serviceId) => ({ practitioner_id: id, service_id: serviceId })),
    ),
  )
  await queryInterface.bulkInsert(
    'working_hours',
    practitioners.flatMap(({ id }) =>
      clinicHours.map((hours) => ({ practitioner_id: id, ...hours })),
    ),
  )
  await queryInterface.bulkUpdate(
    'working_hours',
    { ends_at: '12:30' },
    { practitioner_id: otienoId, iso_weekday: wednesday },
  )

  for (const table of ['services', 'practitioners']) {
    await queryInterface.sequelize.query(
      `SELECT setval(pg_get_serial_sequence('${table}', 'id'), max(id)) FROM ${table}`,
    )
  }
}

export const down: Migration = async (queryInterface) => {
  await queryInterface.bulkDelete('practitioners', {})
  await queryInterface.bulkDelete('services', {})
}
