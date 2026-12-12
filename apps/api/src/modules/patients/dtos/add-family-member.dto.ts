import { z } from 'zod'
import { idFromText } from '../../../shared/dtos/id-param.dto.ts'
import { relationships } from '@dermacare/shared'

export const addFamilyMemberDto = z.object({
  relativeId: z.int32().positive(),
  relationship: z.enum(relationships),
})

export type AddFamilyMemberDto = z.infer<typeof addFamilyMemberDto>

export const familyMemberParamsDto = z.object({ id: idFromText, relativeId: idFromText })
