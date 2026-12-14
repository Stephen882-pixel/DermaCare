import createError from 'http-errors'
import type { Question } from '../../conversations/index.ts'
import type { Connector } from '../connector.ts'
import type { SendActionDto } from '../dtos/send-action.dto.ts'
import type { SendMessageDto } from '../dtos/send-message.dto.ts'

export function describeMessage(
  { cards }: Connector,
  { text, a2uiRendererDataModel }: SendMessageDto,
): Question {
  const typed = Object.values(a2uiRendererDataModel?.surfaces ?? {}).flatMap((values) =>
    Object.entries(cards.data).flatMap(([name, data]) => data.describe(values[name])),
  )
  return { shown: text, written: [text, ...typed].join('\n\n') }
}

// A click uses its card, so the card closes.
export async function describeAction(
  { actions }: Connector,
  { action: { name, context } }: SendActionDto,
): Promise<Question> {
  if (!Object.hasOwn(actions, name)) throw createError(400, 'This action does not exist')
  return { ...(await actions[name].describe(context)), closesCards: true }
}
