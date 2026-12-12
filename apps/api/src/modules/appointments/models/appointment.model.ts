import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { Patient } from '../../patients/index.ts'
import { Practitioner, Service } from '../../practitioners/index.ts'

export type AppointmentStatus =
  'booked' | 'waiting' | 'with_doctor' | 'to_pay' | 'done' | 'missed' | 'cancelled'

export const freeingStatuses: AppointmentStatus[] = ['cancelled', 'missed']

export class Appointment extends Model<
  InferAttributes<Appointment>,
  InferCreationAttributes<Appointment>
> {
  declare id: CreationOptional<number>
  declare patientId: number
  declare practitionerId: number
  declare serviceId: number
  declare courseId: CreationOptional<number | null>
  declare startsAt: Date
  declare endsAt: Date
  declare status: CreationOptional<AppointmentStatus>
  declare onlyWithPractitioner: CreationOptional<boolean>
  declare checkedInAt: CreationOptional<Date | null>
  declare calledInAt: CreationOptional<Date | null>
  declare patient: NonAttribute<Patient>
  declare practitioner: NonAttribute<Practitioner>
  declare service: NonAttribute<Service>
}

Appointment.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    patientId: { type: DataTypes.INTEGER, allowNull: false },
    practitionerId: { type: DataTypes.INTEGER, allowNull: false },
    serviceId: { type: DataTypes.INTEGER, allowNull: false },
    courseId: { type: DataTypes.INTEGER },
    startsAt: { type: DataTypes.DATE, allowNull: false },
    endsAt: { type: DataTypes.DATE, allowNull: false },
    status: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'booked' },
    onlyWithPractitioner: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    checkedInAt: { type: DataTypes.DATE },
    calledInAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'appointments' },
)

Appointment.belongsTo(Patient, { as: 'patient', foreignKey: 'patientId' })
Appointment.belongsTo(Practitioner, { as: 'practitioner', foreignKey: 'practitionerId' })
Appointment.belongsTo(Service, { as: 'service', foreignKey: 'serviceId' })
