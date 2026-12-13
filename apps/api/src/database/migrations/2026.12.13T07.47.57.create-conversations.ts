import { DataTypes, literal } from 'sequelize'
import type { Migration } from '../migrator.ts'

const createdAt = { type: DataTypes.DATE, allowNull: false, defaultValue: literal('now()') }

export const up: Migration = async (queryInterface) => {
  await queryInterface.createTable('conversations', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'users', key: 'id' },
    },
    title: { type: DataTypes.TEXT, allowNull: false },
    created_at: createdAt,
  })

  await queryInterface.createTable('chat_events', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    conversation_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'conversations', key: 'id' },
      onDelete: 'CASCADE',
    },
    role: { type: DataTypes.TEXT, allowNull: false },
    model_message: { type: DataTypes.JSONB, allowNull: false },
    shown_text: { type: DataTypes.TEXT },
    created_at: createdAt,
  })
  await queryInterface.addIndex('chat_events', ['conversation_id'])
}

export const down: Migration = async (queryInterface) => {
  await queryInterface.dropTable('chat_events')
  await queryInterface.dropTable('conversations')
}
