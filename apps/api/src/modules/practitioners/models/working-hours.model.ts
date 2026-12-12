import { DataTypes, Model, type InferAttributes, type InferCreationAttributes } from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'

export class WorkingHours extends Model<
  InferAttributes<WorkingHours>,
  InferCreationAttributes<WorkingHours>
> {
  declare practitionerId: number
  declare isoWeekday: number
  declare startsAt: string
  declare endsAt: string
}

WorkingHours.init(
  {
    practitionerId: { type: DataTypes.INTEGER, primaryKey: true },
    isoWeekday: { type: DataTypes.INTEGER, primaryKey: true },
    startsAt: { type: DataTypes.TIME, allowNull: false },
    endsAt: { type: DataTypes.TIME, allowNull: false },
  },
  { sequelize, tableName: 'working_hours', timestamps: false },
)
