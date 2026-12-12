import { z } from 'zod'

export const futureTime = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value))
  .refine((time) => time > new Date(), 'Choose a time in the future')
