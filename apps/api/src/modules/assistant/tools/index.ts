import {
  addBillItemTool,
  bookAppointmentTool,
  cancelAppointmentTool,
  checkInTool,
} from './acting-tools.ts'
import { findUnbilled, getBillDetails, listUnpaidBills, planPaymentRequest } from './bill-tools.ts'
import { getWaitingRoom, listBookings } from './booking-tools.ts'
import { getCoursePlanTool, planCourseTool } from './course-tools.ts'
import { getNumbers, listMissed } from './overview-tools.ts'
import { findPatient, getPatientDetails } from './patient-tools.ts'
import { getPlanTool, planAbsenceTool, planMoveTool } from './plan-tools.ts'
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
  bookAppointmentTool,
  cancelAppointmentTool,
  checkInTool,
  addBillItemTool,
  planAbsenceTool,
  planMoveTool,
  getPlanTool,
  planCourseTool,
  getCoursePlanTool,
  planPaymentRequest,
]
