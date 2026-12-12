export type AppointmentStatus =
  'booked' | 'waiting' | 'with_doctor' | 'to_pay' | 'done' | 'missed' | 'cancelled'

export type AppointmentDto = {
  id: number
  courseId: number | null
  startsAt: string
  endsAt: string
  status: AppointmentStatus
  onlyWithPractitioner: boolean
  checkedInAt: string | null
  calledInAt: string | null
  patient: { id: number; name: string; phone: string }
  practitioner: { id: number; name: string }
  service: { id: number; name: string }
}
