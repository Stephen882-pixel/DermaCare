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

export type MessageKind = 'booked' | 'moved' | 'cancelled' | 'correction'

export class Message extends Model<InferAttributes<Message>, InferCreationAttributes<Message>> {
  declare id: CreationOptional<number>
  declare patientId: number
  declare appointmentId: number
  declare kind: MessageKind
  declare phone: string
  declare text: string
  declare createdAt: CreationOptional<Date>
  declare patient: NonAttribute<Patient>
}

Message.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    patientId: { type: DataTypes.INTEGER, allowNull: false },
    appointmentId: { type: DataTypes.INTEGER, allowNull: false },
    kind: { type: DataTypes.TEXT, allowNull: false },
    phone: { type: DataTypes.TEXT, allowNull: false },
    text: { type: DataTypes.TEXT, allowNull: false },
    createdAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'messages', updatedAt: false },
)

Message.belongsTo(Patient, { as: 'patient', foreignKey: 'patientId' })
