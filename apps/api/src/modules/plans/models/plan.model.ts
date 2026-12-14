import type { PlanDto, PlanStatus } from '@dermacare/shared'
import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { Absence } from '../../practitioners/index.ts'
import { PlanChange } from './plan-change.model.ts'

export class Plan extends Model<InferAttributes<Plan>, InferCreationAttributes<Plan>> {
  declare id: CreationOptional<number>
  declare kind: PlanDto['kind']
  declare status: CreationOptional<PlanStatus>
  declare absenceId: CreationOptional<number | null>
  declare approvedBy: CreationOptional<number | null>
  declare approvedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare absence: NonAttribute<Absence | null>
  declare changes: NonAttribute<PlanChange[]>
}

Plan.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    kind: { type: DataTypes.TEXT, allowNull: false },
    status: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'open' },
    absenceId: { type: DataTypes.INTEGER },
    approvedBy: { type: DataTypes.INTEGER },
    approvedAt: { type: DataTypes.DATE },
    createdAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'plans' },
)

Plan.belongsTo(Absence, { as: 'absence', foreignKey: 'absenceId' })
Plan.hasMany(PlanChange, { as: 'changes', foreignKey: 'planId' })
