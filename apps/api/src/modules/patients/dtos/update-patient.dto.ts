import type { z } from 'zod'
import { createPatientDto } from './create-patient.dto.ts'

export const updatePatientDto = createPatientDto.partial()

export type UpdatePatientDto = z.infer<typeof updatePatientDto>
