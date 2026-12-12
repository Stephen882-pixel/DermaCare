import {
  DataTypes,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import { Patient } from './patient.model.ts'

export const relationships = ['parent', 'child', 'spouse', 'sibling', 'other'] as const
export type Relationship = (typeof relationships)[number]

export class FamilyLink extends Model<
  InferAttributes<FamilyLink>,
  InferCreationAttributes<FamilyLink>
> {
  declare patientId: number
  declare relativeId: number
  declare relationship: Relationship
  declare relative: NonAttribute<Patient>
}

FamilyLink.init(
  {
    patientId: { type: DataTypes.INTEGER, primaryKey: true },
    relativeId: { type: DataTypes.INTEGER, primaryKey: true },
    relationship: { type: DataTypes.TEXT, allowNull: false },
  },
  { sequelize, tableName: 'family_links', timestamps: false },
)

Patient.hasMany(FamilyLink, { as: 'familyLinks', foreignKey: 'patientId' })
FamilyLink.belongsTo(Patient, { as: 'relative', foreignKey: 'relativeId' })
