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
import { Practitioner, Service } from '../../practitioners/index.ts'

export class CoursePlan extends Model<
  InferAttributes<CoursePlan>,
  InferCreationAttributes<CoursePlan>
> {
  declare id: CreationOptional<number>
  declare patientId: number
  declare practitionerId: number
  declare serviceId: number
  declare firstSessionAt: Date
  declare sessions: number
  declare gapWeeks: number
  declare courseId: CreationOptional<number | null>
  declare patient: NonAttribute<Patient>
  declare practitioner: NonAttribute<Practitioner>
  declare service: NonAttribute<Service>
}

CoursePlan.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    patientId: { type: DataTypes.INTEGER, allowNull: false },
    practitionerId: { type: DataTypes.INTEGER, allowNull: false },
    serviceId: { type: DataTypes.INTEGER, allowNull: false },
    firstSessionAt: { type: DataTypes.DATE, allowNull: false },
    sessions: { type: DataTypes.INTEGER, allowNull: false },
    gapWeeks: { type: DataTypes.INTEGER, allowNull: false },
    courseId: { type: DataTypes.INTEGER },
  },
  { sequelize, tableName: 'course_plans' },
)

CoursePlan.belongsTo(Patient, { as: 'patient', foreignKey: 'patientId' })
CoursePlan.belongsTo(Practitioner, { as: 'practitioner', foreignKey: 'practitionerId' })
CoursePlan.belongsTo(Service, { as: 'service', foreignKey: 'serviceId' })
