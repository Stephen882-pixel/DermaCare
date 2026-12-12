import { z } from 'zod'
import { relationships } from '@dermacare/shared'

export const addFamilyMemberDto = z.object({
  relativeId: z.int32().positive(),
  relationship: z.enum(relationships),
})

export type AddFamilyMemberDto = z.infer<typeof addFamilyMemberDto>
