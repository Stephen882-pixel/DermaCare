export { Appointment } from './models/appointment.model.ts'
export { lockAppointments } from './repositories/appointment.repository.ts'
export { appointmentRoutes } from './routes/appointment.routes.ts'
export { slotRoutes } from './routes/slot.routes.ts'
export { waitingRoomRoutes } from './routes/waiting-room.routes.ts'
export {
  changeBooking,
  createBooking,
  getAppointment,
  listAppointments,
} from './services/appointment.service.ts'
export { completeVisit, explainOverlap } from './services/save-booking.ts'
export { findSlots } from './services/slot.service.ts'
export { listWaitingPatients } from './services/waiting-room.service.ts'
