import { Op } from 'sequelize'
import type { CreatePatientDto } from '../dtos/create-patient.dto.ts'
import { Patient } from '../models/patient.model.ts'

const maxResults = 50

export function searchPatients(search: string) {
  const name = search.replace(/[\\%_]/g, '\\$&')
  const digits = /[a-z]/i.test(search) ? '' : search.replace(/\D/g, '').replace(/^0/, '')

  return Patient.findAll({
    where: {
      [Op.or]: [
        { name: { [Op.iLike]: `%${name}%` } },
        ...(digits ? [{ phone: { [Op.like]: `%${digits}%` } }] : []),
      ],
    },
    order: ['name', 'id'],
    limit: maxResults,
  })
}

export function findPatientById(id: number) {
  return Patient.findByPk(id)
}

export function createPatient(data: CreatePatientDto) {
  return Patient.create(data)
}
