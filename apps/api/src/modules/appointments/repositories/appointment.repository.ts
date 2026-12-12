import { Op, type CreationAttributes, type WhereOptions } from 'sequelize'
import { Appointment, freeingStatuses } from '../models/appointment.model.ts'

const details = ['patient', 'practitioner', 'service']

type Filter = {
  startsFrom?: Date
  startsBefore?: Date
  patientId?: number
  practitionerId?: number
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
    attributes: ['practitionerId', 'startsAt', 'endsAt'],
    where: {
      startsAt: { [Op.gte]: startsFrom, [Op.lt]: startsBefore },
      status: { [Op.notIn]: freeingStatuses },
    },
  })
}

export async function createAppointment(data: CreationAttributes<Appointment>) {
  const appointment = await Appointment.create(data)
  return appointment.reload({ include: details })
}
