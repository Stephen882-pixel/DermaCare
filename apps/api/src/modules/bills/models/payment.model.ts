import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import type { Bill } from './bill.model.ts'

export const paymentMethods = ['cash', 'card', 'mpesa'] as const
export type PaymentMethod = (typeof paymentMethods)[number]

export class Payment extends Model<InferAttributes<Payment>, InferCreationAttributes<Payment>> {
  declare id: CreationOptional<number>
  declare billId: number
  declare method: PaymentMethod
  declare amount: number
  declare reference: string | null
  declare createdAt: CreationOptional<Date>
  declare bill: NonAttribute<Bill>
}

Payment.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    billId: { type: DataTypes.INTEGER, allowNull: false },
    method: { type: DataTypes.TEXT, allowNull: false },
    amount: { type: DataTypes.INTEGER, allowNull: false },
    reference: { type: DataTypes.TEXT },
    createdAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'payments', updatedAt: false },
)
