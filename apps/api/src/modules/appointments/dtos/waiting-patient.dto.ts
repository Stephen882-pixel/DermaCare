import type { AppointmentDto } from '@dermacare/shared'

export type WaitingPatientDto = AppointmentDto & { waitedMinutes: number }
