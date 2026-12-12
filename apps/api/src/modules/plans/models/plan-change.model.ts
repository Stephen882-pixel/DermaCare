import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { Appointment } from '../../appointments/index.ts'
import { Practitioner } from '../../practitioners/index.ts'

export class PlanChange extends Model<
  InferAttributes<PlanChange>,
  InferCreationAttributes<PlanChange>
> {
  declare id: CreationOptional<number>
  declare planId: CreationOptional<number>
  declare appointmentId: number
  declare fromPractitionerId: number
  declare fromStartsAt: Date
  declare toPractitionerId: number | null
  declare toStartsAt: Date | null
  declare reason: string
  declare appointment: NonAttribute<Appointment>
  declare fromPractitioner: NonAttribute<Practitioner>
  declare toPractitioner: NonAttribute<Practitioner | null>
}

PlanChange.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    planId: { type: DataTypes.INTEGER },
    appointmentId: { type: DataTypes.INTEGER, allowNull: false },
    fromPractitionerId: { type: DataTypes.INTEGER, allowNull: false },
    fromStartsAt: { type: DataTypes.DATE, allowNull: false },
    toPractitionerId: { type: DataTypes.INTEGER },
    toStartsAt: { type: DataTypes.DATE },
    reason: { type: DataTypes.TEXT, allowNull: false },
  },
  { sequelize, tableName: 'plan_changes', timestamps: false },
)

PlanChange.belongsTo(Appointment, { as: 'appointment', foreignKey: 'appointmentId' })
PlanChange.belongsTo(Practitioner, { as: 'fromPractitioner', foreignKey: 'fromPractitionerId' })
PlanChange.belongsTo(Practitioner, { as: 'toPractitioner', foreignKey: 'toPractitionerId' })
