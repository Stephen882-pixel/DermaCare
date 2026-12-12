import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { Service } from '../../practitioners/index.ts'

export class BillItem extends Model<InferAttributes<BillItem>, InferCreationAttributes<BillItem>> {
  declare id: CreationOptional<number>
  declare billId: number
  declare serviceId: number
  declare price: number
  declare service: NonAttribute<Service>
}

BillItem.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    billId: { type: DataTypes.INTEGER, allowNull: false },
    serviceId: { type: DataTypes.INTEGER, allowNull: false },
    price: { type: DataTypes.INTEGER, allowNull: false },
  },
  { sequelize, tableName: 'bill_items', timestamps: false },
)

BillItem.belongsTo(Service, { as: 'service', foreignKey: 'serviceId' })
