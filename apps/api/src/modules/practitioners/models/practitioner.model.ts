import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { Absence } from './absence.model.ts'
import { Service } from './service.model.ts'
import { WorkingHours } from './working-hours.model.ts'

export class Practitioner extends Model<
  InferAttributes<Practitioner>,
  InferCreationAttributes<Practitioner>
> {
  declare id: CreationOptional<number>
  declare name: string
  declare role: string
  declare services: NonAttribute<Service[]>
  declare workingHours: NonAttribute<WorkingHours[]>
  declare absences: NonAttribute<Absence[]>
}

Practitioner.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.TEXT, allowNull: false },
    role: { type: DataTypes.TEXT, allowNull: false },
  },
  { sequelize, tableName: 'practitioners', timestamps: false },
)

Practitioner.belongsToMany(Service, {
  through: 'practitioner_services',
  as: 'services',
  foreignKey: 'practitionerId',
  otherKey: 'serviceId',
  timestamps: false,
})
Practitioner.hasMany(WorkingHours, { as: 'workingHours', foreignKey: 'practitionerId' })
Practitioner.hasMany(Absence, { as: 'absences', foreignKey: 'practitionerId' })
