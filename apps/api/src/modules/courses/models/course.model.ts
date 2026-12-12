import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { Patient } from '../../patients/index.ts'
import { Service } from '../../practitioners/index.ts'

export class Course extends Model<InferAttributes<Course>, InferCreationAttributes<Course>> {
  declare id: CreationOptional<number>
  declare patientId: number
  declare serviceId: number
  declare patient: NonAttribute<Patient>
  declare service: NonAttribute<Service>
}

Course.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    patientId: { type: DataTypes.INTEGER, allowNull: false },
    serviceId: { type: DataTypes.INTEGER, allowNull: false },
  },
  { sequelize, tableName: 'courses' },
)

Course.belongsTo(Patient, { as: 'patient', foreignKey: 'patientId' })
Course.belongsTo(Service, { as: 'service', foreignKey: 'serviceId' })
