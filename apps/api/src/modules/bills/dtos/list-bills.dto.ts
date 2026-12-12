import { z } from 'zod'
import { idFromText } from '../../../shared/dtos/id-param.dto.ts'

export const listBillsDto = z.object({
  patientId: idFromText.optional(),
  appointmentId: idFromText.optional(),
  unpaid: z.stringbool().optional(),
})

export type ListBillsDto = z.infer<typeof listBillsDto>
