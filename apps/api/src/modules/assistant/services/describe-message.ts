import type { Question } from '../../conversations/index.ts'
import type { SendMessageDto } from '../dtos/send-message.dto.ts'

export function describeMessage({ text, a2uiRendererDataModel }: SendMessageDto): Question {
  const cards = Object.values(a2uiRendererDataModel?.surfaces ?? {}).flatMap((data) => [
    ...(data.patient ? [`The open PatientForm has: ${JSON.stringify(data.patient)}`] : []),
    ...(data.text
      ? [
          `I changed the open MessageDraft myself, or left it as it was. It now says: ${JSON.stringify(data.text)}. A new text has to keep everything it asks for.`,
        ]
      : []),
  ])
  return { shown: text, written: [text, ...cards].join('\n\n') }
}
