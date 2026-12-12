import type { AppointmentStatus } from '@dermacare/shared'
import { Op, type CreationAttributes, type Transaction, type WhereOptions } from 'sequelize'
import { Appointment, freeingStatuses } from '../models/appointment.model.ts'

const details = ['patient', 'practitioner', 'service']

type Filter = {
  startsFrom?: Date
  startsBefore?: Date
  patientId?: number
  practitionerId?: number
  courseId?: number
  status?: AppointmentStatus
}

export function findAppointments(
  { startsFrom, startsBefore, ...columns }: Filter,
  transaction?: Transaction,
) {
  const where: WhereOptions<Appointment>[] = Object.entries(columns)
    .filter(([, value]) => value)
    .map(([column, value]) => ({ [column]: value }))
  if (startsFrom) where.push({ startsAt: { [Op.gte]: startsFrom } })
  if (startsBefore) where.push({ startsAt: { [Op.lt]: startsBefore } })

  return Appointment.findAll({
    where: { [Op.and]: where },
    include: details,
    order: ['startsAt', 'id'],
    transaction,
  })
}

export function findAppointmentById(id: number) {
  return Appointment.findByPk(id, { include: details })
}

export function findBusyTimes(startsFrom: Date, startsBefore: Date) {
  return Appointment.findAll({
    attributes: ['id', 'practitionerId', 'patientId', 'startsAt', 'endsAt'],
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

export function lockAppointments(ids: number[], transaction: Transaction) {
  return Appointment.findAll({
    where: { id: ids },
    order: ['id'],
    transaction,
    lock: transaction.LOCK.UPDATE,
  })
}

export function loadDetails(appointment: Appointment, transaction: Transaction) {
  return appointment.reload({ include: details, transaction })
}
