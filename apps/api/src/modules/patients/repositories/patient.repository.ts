import { Op, type OrderItem, type Transaction } from 'sequelize'
import type { CreatePatientDto } from '../dtos/create-patient.dto.ts'
import { Patient } from '../models/patient.model.ts'
import { findPatientIdsByRelativeName } from './family-link.repository.ts'

const maxResults = 50
const withFamily = { association: 'familyLinks', include: ['relative'] }
const byRelative: OrderItem = ['familyLinks', 'relativeId', 'ASC']

export async function searchPatients(search: string) {
  const namePattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`
  const digits = /[a-z]/i.test(search) ? '' : search.replace(/\D/g, '').replace(/^0/, '')

  return Patient.findAll({
    where: {
      [Op.or]: [
        { name: { [Op.iLike]: namePattern } },
        { id: await findPatientIdsByRelativeName(namePattern) },
        ...(digits ? [{ phone: { [Op.like]: `%${digits}%` } }] : []),
      ],
    },
    include: withFamily,
    order: ['name', 'id', byRelative],
    limit: maxResults,
  })
}

export function findPatientById(id: number) {
  return Patient.findByPk(id, { include: withFamily, order: [byRelative] })
}

export function createPatient(data: CreatePatientDto, transaction: Transaction) {
  return Patient.create(data, { transaction })
}
