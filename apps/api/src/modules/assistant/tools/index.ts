import { findUnbilled, getBillDetails, listUnpaidBills } from './bill-tools.ts'
import { getWaitingRoom, listBookings } from './booking-tools.ts'
import { getNumbers, listMissed } from './overview-tools.ts'
import { findPatient, getPatientDetails } from './patient-tools.ts'
import { findFreeSlots } from './slot-tools.ts'

export const tools = [
  findPatient,
  getPatientDetails,
  listBookings,
  getWaitingRoom,
  findFreeSlots,
  getBillDetails,
  listUnpaidBills,
  findUnbilled,
  getNumbers,
  listMissed,
]
