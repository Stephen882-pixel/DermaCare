import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'
import type { FindSlotsDto } from '../dtos/find-slots.dto.ts'

export class SlotSearch extends Model<
  InferAttributes<SlotSearch>,
  InferCreationAttributes<SlotSearch>
> {
  declare id: CreationOptional<number>
  declare search: FindSlotsDto
}

SlotSearch.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    search: { type: DataTypes.JSONB, allowNull: false },
  },
  { sequelize, tableName: 'slot_searches', updatedAt: false },
)
