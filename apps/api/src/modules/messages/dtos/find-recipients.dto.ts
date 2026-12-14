import { z } from 'zod'
import { idFromText } from '../../../shared/dtos/id-param.dto.ts'

export const findRecipientsDto = z.object({
  appointmentIds: z.preprocess((ids) => String(ids).split(','), z.array(idFromText).min(1).max(50)),
})
