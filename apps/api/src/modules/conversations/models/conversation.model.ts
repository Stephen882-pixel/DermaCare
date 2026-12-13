import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'

export class Conversation extends Model<
  InferAttributes<Conversation>,
  InferCreationAttributes<Conversation>
> {
  declare id: CreationOptional<number>
  declare userId: number
  declare title: CreationOptional<string>
  declare createdAt: CreationOptional<Date>
}

Conversation.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.TEXT, allowNull: false, defaultValue: 'New conversation' },
    createdAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'conversations', updatedAt: false },
)
