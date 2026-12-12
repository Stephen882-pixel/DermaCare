import { z } from 'zod'

export const idParamDto = z.object({
  id: z.coerce.number().pipe(z.int32().positive()),
})
