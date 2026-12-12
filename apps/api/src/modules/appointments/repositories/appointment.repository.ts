import { Op, type CreationAttributes, type Transaction, type WhereOptions } from 'sequelize'
import { Appointment, freeingStatuses } from '../models/appointment.model.ts'

const details = ['patient', 'practitioner', 'service']

type Filter = {
  startsFrom?: Date
  startsBefore?: Date
  patientId?: number
  practitionerId?: number
  courseId?: number
}

export function findAppointments({ startsFrom, startsBefore, ...ids }: Filter) {
  const where: WhereOptions<Appointment>[] = Object.entries(ids)
    .filter(([, id]) => id)
    .map(([column, id]) => ({ [column]: id }))
  if (startsFrom) where.push({ startsAt: { [Op.gte]: startsFrom } })
  if (startsBefore) where.push({ startsAt: { [Op.lt]: startsBefore } })

  return Appointment.findAll({
    where: { [Op.and]: where },
    include: details,
    order: ['startsAt', 'id'],
  })
}

export function findBusyTimes(startsFrom: Date, startsBefore: Date) {
  return Appointment.findAll({
    attributes: ['practitionerId', 'patientId', 'startsAt', 'endsAt'],
    where: {
      startsAt: { [Op.gte]: startsFrom, [Op.lt]: startsBefore },
      status: { [Op.notIn]: freeingStatuses },
    },
  })
}

export function createAppointment(data: CreationAttributes<Appointment>, transaction: Transaction) {
  return Appointment.create(data, { transaction })
}

export function lockAppointment(id: number, transaction: Transaction) {
  return Appointment.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE })
}

export function loadDetails(appointment: Appointment, transaction: Transaction) {
  return appointment.reload({ include: details, transaction })
}
