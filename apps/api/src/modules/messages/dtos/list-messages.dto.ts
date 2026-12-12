import { z } from 'zod'
import { idFromText } from '../../../shared/dtos/id-param.dto.ts'

export const listMessagesDto = z.object({ patientId: idFromText.optional() })

export type ListMessagesDto = z.infer<typeof listMessagesDto>
