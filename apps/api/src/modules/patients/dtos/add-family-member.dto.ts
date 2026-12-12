import { z } from 'zod'
import { relationships } from '../models/family-link.model.ts'

export const addFamilyMemberDto = z.object({
  relativeId: z.int32().positive(),
  relationship: z.enum(relationships),
})

export type AddFamilyMemberDto = z.infer<typeof addFamilyMemberDto>
