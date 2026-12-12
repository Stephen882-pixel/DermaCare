import type { Payer } from '@dermacare/shared'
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
import { Patient } from '../../patients/index.ts'
import { BillItem } from './bill-item.model.ts'
import { Payment } from './payment.model.ts'

export class Bill extends Model<InferAttributes<Bill>, InferCreationAttributes<Bill>> {
  declare id: CreationOptional<number>
  declare patientId: number
  declare appointmentId: number
  declare payer: Payer
  declare createdAt: CreationOptional<Date>
  declare patient: NonAttribute<Patient>
  declare appointment: NonAttribute<Appointment>
  declare items: NonAttribute<BillItem[]>
  declare payments: NonAttribute<Payment[]>
}

Bill.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    patientId: { type: DataTypes.INTEGER, allowNull: false },
    appointmentId: { type: DataTypes.INTEGER, allowNull: false, unique: true },
    payer: { type: DataTypes.TEXT, allowNull: false },
    createdAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'bills' },
)

Bill.belongsTo(Patient, { as: 'patient', foreignKey: 'patientId' })
Bill.hasMany(BillItem, { as: 'items', foreignKey: 'billId' })
Bill.hasMany(Payment, { as: 'payments', foreignKey: 'billId' })
Bill.belongsTo(Appointment, { as: 'appointment', foreignKey: 'appointmentId' })
Payment.belongsTo(Bill, { as: 'bill', foreignKey: 'billId' })
