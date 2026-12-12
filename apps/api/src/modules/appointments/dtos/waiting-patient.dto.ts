import type { AppointmentDto } from './appointment.dto.ts'

export type WaitingPatientDto = AppointmentDto & { waitedMinutes: number }
