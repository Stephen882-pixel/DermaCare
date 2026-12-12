import { z } from 'zod'

export const idFromText = z.coerce.number().pipe(z.int32().positive())

export const idParamDto = z.object({ id: idFromText })
