import type { Question } from '../../conversations/index.ts'
import type { SendMessageDto } from '../dtos/send-message.dto.ts'

export function describeMessage({ text, a2uiRendererDataModel }: SendMessageDto): Question {
  const forms = Object.values(a2uiRendererDataModel?.surfaces ?? {})
    .flatMap(({ patient }) => patient ?? [])
    .map((patient) => `The open PatientForm has: ${JSON.stringify(patient)}`)
  return { shown: text, written: [text, ...forms].join('\n\n') }
}
