import { z } from 'zod'

export const createBillDto = z.object({ appointmentId: z.int32().positive() })
