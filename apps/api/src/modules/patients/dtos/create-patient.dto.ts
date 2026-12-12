import { z } from 'zod'
import { clinicToday } from '../../../shared/clinic-time.ts'
import { payers } from '../models/patient.model.ts'

const phone = z
  .string()
  .transform((value) => value.replace(/[\s()-]/g, '').replace(/^0/, '+254'))
  .pipe(z.string().regex(/^\+\d{9,15}$/, 'Use a number like 0700 000 001 or +254 700 000 001'))

const dateOfBirth = z.iso
  .date()
  .refine((date) => date <= clinicToday(), 'Date of birth cannot be in the future')

export const createPatientDto = z.object({
  name: z.string().trim().min(1),
  phone,
  dateOfBirth,
  payer: z.enum(payers),
  notes: z.string().trim().optional(),
})

export type CreatePatientDto = z.infer<typeof createPatientDto>
