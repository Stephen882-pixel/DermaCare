import type { AbsenceReason } from '@dermacare/shared'
import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'

export const absenceReasons: AbsenceReason[] = ['sick', 'leave']

export class Absence extends Model<InferAttributes<Absence>, InferCreationAttributes<Absence>> {
  declare id: CreationOptional<number>
  declare practitionerId: number
  declare fromDate: string
  declare toDate: string
  declare reason: AbsenceReason
  declare isConfirmed: CreationOptional<boolean>
}

Absence.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    practitionerId: { type: DataTypes.INTEGER, allowNull: false },
    fromDate: { type: DataTypes.DATEONLY, allowNull: false },
    toDate: { type: DataTypes.DATEONLY, allowNull: false },
    reason: { type: DataTypes.TEXT, allowNull: false },
    isConfirmed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { sequelize, tableName: 'absences', timestamps: false },
)
