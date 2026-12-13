export { createAppointmentDto } from './dtos/create-appointment.dto.ts'
export { Appointment } from './models/appointment.model.ts'
export { lockAppointments } from './repositories/appointment.repository.ts'
export { appointmentRoutes } from './routes/appointment.routes.ts'
export { slotRoutes } from './routes/slot.routes.ts'
export { waitingRoomRoutes } from './routes/waiting-room.routes.ts'
export {
  bookAppointment,
  cancelAppointment,
  changeBooking,
  createBooking,
  getAppointment,
  listAppointments,
} from './services/appointment.service.ts'
export { completeVisit, explainOverlap } from './services/save-booking.ts'
export { findSlots } from './services/slot.service.ts'
export { repeatSlotSearch, saveSlotSearch } from './services/slot-search.service.ts'
export { checkIn, listWaitingPatients } from './services/waiting-room.service.ts'
