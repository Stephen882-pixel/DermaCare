import { z } from 'zod'
import { futureTime } from '../../../shared/dtos/future-time.dto.ts'
import { idFromText } from '../../../shared/dtos/id-param.dto.ts'

export const changeParamsDto = z.object({ id: idFromText, changeId: idFromText })

export const editChangeDto = z.object({
  practitionerId: z.int32().positive(),
  startsAt: futureTime,
})

export type EditChangeDto = z.infer<typeof editChangeDto>
