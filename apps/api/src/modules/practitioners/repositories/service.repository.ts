import { Service } from '../models/service.model.ts'

export function findServiceById(id: number) {
  return Service.findByPk(id)
}
