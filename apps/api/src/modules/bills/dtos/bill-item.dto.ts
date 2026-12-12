import { z } from 'zod'
import { idFromText } from '../../../shared/dtos/id-param.dto.ts'

export const addBillItemDto = z.object({ serviceId: z.int32().positive() })

export const billItemParamsDto = z.object({ id: idFromText, itemId: idFromText })
