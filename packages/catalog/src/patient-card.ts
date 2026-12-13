import type { ComponentApi } from '@a2ui/web_core'
import { z } from 'zod'

export const patientCard = {
  name: 'PatientCard',
  schema: z.strictObject({
    patientId: z
      .number()
      .int()
      .positive()
      .describe('A patientId that a tool returned. A number without quotes, such as 12.'),
  }),
} satisfies ComponentApi
