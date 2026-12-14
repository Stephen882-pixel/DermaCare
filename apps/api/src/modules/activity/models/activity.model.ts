import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'

export type ActivityAction =
  | 'appointment.booked'
  | 'appointment.updated'
  | 'appointment.cancelled'
  | 'appointment.walk_in_added'
  | 'appointment.checked_in'
  | 'appointment.called_in'
  | 'appointment.finished'
  | 'appointment.missed'
  | 'appointment.done'
  | 'bill.created'
  | 'bill.item_added'
  | 'bill.item_removed'
  | 'bill.payment_prepared'
  | 'bill.payment_added'
  | 'course.planned'
  | 'course.booked'
  | 'message.sent'
  | 'patient.registered'
  | 'plan.created'
  | 'plan.change_edited'
  | 'plan.approved'
  | 'plan.cancelled'
  | 'plan.undone'
  | 'patient.updated'
  | 'patient.family_linked'
  | 'patient.family_unlinked'

export class Activity extends Model<InferAttributes<Activity>, InferCreationAttributes<Activity>> {
  declare id: CreationOptional<number>
  declare userId: number
  declare action: ActivityAction
  declare details: object
  declare byAssistant: CreationOptional<boolean>
}

Activity.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    action: { type: DataTypes.TEXT, allowNull: false },
    details: { type: DataTypes.JSONB, allowNull: false },
    byAssistant: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { sequelize, tableName: 'activity_log', updatedAt: false },
)
