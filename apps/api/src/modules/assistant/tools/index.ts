import { getWaitingRoom, listBookings } from './booking-tools.ts'
import { findPatient, getPatientDetails } from './patient-tools.ts'

export const tools = [findPatient, getPatientDetails, listBookings, getWaitingRoom]
