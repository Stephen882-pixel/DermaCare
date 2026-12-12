import { z } from 'zod'

export const searchPatientsDto = z.object({
  search: z.string().trim().default(''),
})
