import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'

export const payers = ['self', 'sha', 'private'] as const
export type Payer = (typeof payers)[number]

export class Patient extends Model<InferAttributes<Patient>, InferCreationAttributes<Patient>> {
  declare id: CreationOptional<number>
  declare name: string
  declare phone: string
  declare dateOfBirth: string
  declare payer: Payer
  declare notes: CreationOptional<string>
}

Patient.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.TEXT, allowNull: false },
    phone: { type: DataTypes.TEXT, allowNull: false },
    dateOfBirth: { type: DataTypes.DATEONLY, allowNull: false },
    payer: { type: DataTypes.TEXT, allowNull: false },
    notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  },
  { sequelize, tableName: 'patients' },
)
