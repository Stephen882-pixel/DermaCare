import { Op, type CreationAttributes, type Transaction } from 'sequelize'
import { Message } from '../models/message.model.ts'

const maxResults = 100

export function findMessages(filter: { patientId?: number }) {
  return Message.findAll({
    where: filter,
    include: ['patient'],
    order: [['id', 'DESC']],
    limit: maxResults,
  })
}

export function findMessageById(id: number) {
  return Message.findByPk(id, { include: ['patient'], rejectOnEmpty: true })
}

export function findMessagesByIds(ids: number[]) {
  return Message.findAll({ where: { id: ids }, include: ['patient'], order: ['id'] })
}

export function countBookingMessages(appointmentId: number) {
  return Message.count({ where: { appointmentId, kind: { [Op.ne]: 'other' } } })
}

export function createMessage(data: CreationAttributes<Message>, transaction: Transaction) {
  return Message.create(data, { transaction })
}
