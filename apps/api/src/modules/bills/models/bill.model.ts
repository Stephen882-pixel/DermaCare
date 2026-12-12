import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { Patient, type Payer } from '../../patients/index.ts'
import { BillItem } from './bill-item.model.ts'

export class Bill extends Model<InferAttributes<Bill>, InferCreationAttributes<Bill>> {
  declare id: CreationOptional<number>
  declare patientId: number
  declare appointmentId: number
  declare payer: Payer
  declare createdAt: CreationOptional<Date>
  declare patient: NonAttribute<Patient>
  declare items: NonAttribute<BillItem[]>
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
