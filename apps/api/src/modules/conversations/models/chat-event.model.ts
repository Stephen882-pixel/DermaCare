import type { AgentToRendererMessage } from '@dermacare/catalog'
import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize'
import { sequelize } from '../../../database/sequelize.ts'

export class ChatEvent extends Model<
  InferAttributes<ChatEvent>,
  InferCreationAttributes<ChatEvent>
> {
  declare id: CreationOptional<number>
  declare conversationId: number
  declare role: 'user' | 'assistant' | 'tool'
  declare modelMessage: object
  declare shownText: string | null
  declare a2ui: CreationOptional<AgentToRendererMessage[]>
  declare closesCards: CreationOptional<boolean>
  declare createdAt: CreationOptional<Date>
}

ChatEvent.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    conversationId: { type: DataTypes.INTEGER, allowNull: false },
    role: { type: DataTypes.TEXT, allowNull: false },
    modelMessage: { type: DataTypes.JSONB, allowNull: false },
    shownText: { type: DataTypes.TEXT },
    a2ui: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    closesCards: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: { type: DataTypes.DATE },
  },
  { sequelize, tableName: 'chat_events', updatedAt: false },
)
