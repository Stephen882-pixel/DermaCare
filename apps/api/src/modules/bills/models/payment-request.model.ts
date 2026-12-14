import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'

export class PaymentRequest extends Model<
  InferAttributes<PaymentRequest>,
  InferCreationAttributes<PaymentRequest>
> {
  declare id: CreationOptional<number>
  declare billId: number
  declare amount: number
  declare paymentId: CreationOptional<number | null>
}

PaymentRequest.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    billId: { type: DataTypes.INTEGER, allowNull: false },
    amount: { type: DataTypes.INTEGER, allowNull: false },
    paymentId: { type: DataTypes.INTEGER },
  },
  { sequelize, tableName: 'payment_requests', updatedAt: false },
)
