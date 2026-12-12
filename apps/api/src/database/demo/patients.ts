import { payers } from '@dermacare/shared'
import type { CreationAttributes } from 'sequelize'
import type { Patient } from '../../modules/patients/models/patient.model.ts'

const firstNames = [
  'Grace',
  'Peter',
  'Faith',
  'Kevin',
  'Akinyi',
  'James',
  'Nekesa',
  'Samuel',
  'Amina',
  'Joseph',
  'Chepkoech',
  'Dennis',
  'Mercy',
  'Hassan',
  'Wangari',
  'Victor',
  'Esther',
  'Kiprop',
]
const lastNames = [
  'Mwangi',
  'Omondi',
  'Mutua',
  'Cheruiyot',
  'Wafula',
  'Abdi',
  'Kimani',
  'Atieno',
  'Musyoka',
  'Koech',
  'Barasa',
  'Ndungu',
  'Okello',
  'Kilonzo',
  'Rotich',
  'Waweru',
  'Simiyu',
]

const count = 54
const firstPhoneNumber = 6

export const demoPatients: CreationAttributes<Patient>[] = Array.from(
  { length: count },
  (_, i) => ({
    name: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
    phone: `+254700000${String(firstPhoneNumber + i).padStart(3, '0')}`,
    dateOfBirth: `${1950 + ((i * 7) % 60)}-${String(1 + (i % 12)).padStart(2, '0')}-15`,
    payer: payers[i % payers.length],
  }),
)
