import {
  addDays,
  addMinutes,
  clinicDay,
  clinicInstant,
  clinicToday,
} from '../../shared/clinic-time.ts'
import type { Patient } from '../../modules/patients/models/patient.model.ts'
import type { Service } from '../../modules/practitioners/models/service.model.ts'
import { Diary, type DemoBooking } from './diary.ts'

const kamau = 1
const otieno = 2
const hassan = 3
const lilian = 4
const saturday = 6
const sunday = 7

const consultation = 1
const review = 2
const moleRemoval = 4
const woundCheck = 6
const laser = 7
const peel = 8

const ordinaryServices: Record<number, number[]> = {
  [kamau]: [review, consultation],
  [otieno]: [consultation, review],
  [hassan]: [consultation, 3, woundCheck, moleRemoval, 5],
  [lilian]: [laser, peel],
}

type VisitState = Pick<DemoBooking, 'status' | 'checkedInAt' | 'calledInAt' | 'payment'>

export type DemoPeople = { daniel: Patient; coursePatient: Patient; others: Patient[] }

const weekdayOf = (date: string) => clinicDay(clinicInstant(date, '12:00')).isoWeekday

function findDate(start: string, step: 1 | -1, isWanted: (isoWeekday: number) => boolean) {
  let date = addDays(start, step)
  while (!isWanted(weekdayOf(date))) date = addDays(date, step)
  return date
}

const isOpen = (isoWeekday: number) => isoWeekday !== sunday

function finishedVisit(startsAt: Date, index: number): VisitState {
  return {
    status: 'done',
    checkedInAt: addMinutes(startsAt, -(index % 12)),
    calledInAt: addMinutes(startsAt, index % 17),
    payment: 'full',
  }
}

function roundToQuarter(instant: Date) {
  return new Date(Math.floor(instant.getTime() / (15 * 60_000)) * 15 * 60_000)
}

export function planDemoBookings(
  services: Service[],
  { daniel, coursePatient, others }: DemoPeople,
  courseId: number,
) {
  const now = new Date()
  const today = clinicToday()
  const diary = new Diary()
  const service = (id: number) => services.find((candidate) => candidate.id === id)!
  const patient = (index: number) => others[index % others.length].id

  function addSickDoctorDay() {
    const date = findDate(today, 1, isOpen)
    const visits = [
      ['09:00', consultation],
      ['09:30', review],
      ['10:00', review],
      ['10:30', consultation],
      ['11:15', review],
      ['11:45', consultation],
    ] as const

    visits.forEach(([time, serviceId], index) =>
      diary.add({
        patientId: patient(index),
        practitionerId: otieno,
        service: service(serviceId),
        startsAt: clinicInstant(date, time),
        status: 'booked',
        onlyWithPractitioner: time === '10:00',
      }),
    )
    return date
  }

  function addLaserClash() {
    const firstSaturday = findDate(today, 1, (isoWeekday) => isoWeekday === saturday)
    const clashDate = addDays(firstSaturday, 28)

    for (const [index, time] of ['09:00', '09:45', '10:30', '11:15'].entries()) {
      diary.add({
        patientId: patient(10 + index),
        practitionerId: lilian,
        service: service(laser),
        startsAt: clinicInstant(clashDate, time),
        status: 'booked',
      })
    }
  }

  function addPatientsOfToday() {
    const quarter = roundToQuarter(now)
    const latest = clinicInstant(today, '23:00')
    const base = quarter < latest ? quarter : latest

    const waiting = [
      { practitionerId: kamau, startsIn: 0, waited: 32 },
      { practitionerId: otieno, startsIn: 0, waited: 18 },
      { practitionerId: hassan, startsIn: 15, waited: 11 },
      { practitionerId: kamau, startsIn: 15, waited: 4 },
    ]
    waiting.forEach(({ practitionerId, startsIn, waited }, index) =>
      diary.add({
        patientId: patient(20 + index),
        practitionerId,
        service: service(practitionerId === hassan ? woundCheck : review),
        startsAt: addMinutes(base, startsIn),
        status: 'waiting',
        checkedInAt: addMinutes(now, -waited),
      }),
    )

    diary.add({
      patientId: patient(24),
      practitionerId: lilian,
      service: service(peel),
      startsAt: addMinutes(base, -15),
      status: 'with_doctor',
      checkedInAt: addMinutes(base, -25),
      calledInAt: addMinutes(base, -12),
    })

    const removal = addMinutes(base, -90)
    diary.add({
      ...finishedVisit(removal, 5),
      patientId: daniel.id,
      practitionerId: hassan,
      service: service(moleRemoval),
      startsAt: removal,
      status: 'to_pay',
      payment: 900,
    })

    const unbilled = addMinutes(base, -60)
    diary.add({
      ...finishedVisit(unbilled, 3),
      patientId: patient(25),
      practitionerId: kamau,
      service: service(consultation),
      startsAt: unbilled,
      status: 'to_pay',
      payment: undefined,
    })
  }

  function addMissedWithoutNewBooking() {
    let date = today
    for (const missedPatient of others.slice(-3)) {
      date = findDate(date, -1, isOpen)
      diary.add({
        patientId: missedPatient.id,
        practitionerId: kamau,
        service: service(review),
        startsAt: clinicInstant(date, '10:30'),
        status: 'missed',
      })
    }
  }

  function addCourse() {
    const nextTuesday = findDate(today, 1, (isoWeekday) => isoWeekday === 2)
    for (const days of [-21, 0, 21]) {
      const startsAt = clinicInstant(addDays(nextTuesday, days), '15:30')
      diary.add({
        ...(days < 0 ? finishedVisit(startsAt, 4) : { status: 'booked' }),
        patientId: coursePatient.id,
        practitionerId: lilian,
        service: service(peel),
        startsAt,
        courseId,
      })
    }
  }

  function addOrdinaryDays(sickDoctorDate: string) {
    const regulars = others.slice(0, -3)
    let index = 0

    for (let date = addDays(today, -28); date <= addDays(today, 42); date = addDays(date, 1)) {
      const isoWeekday = weekdayOf(date)
      if (!isOpen(isoWeekday)) continue

      for (const practitionerId of [kamau, otieno, hassan, lilian]) {
        if (practitionerId === otieno && date === sickDoctorDate) continue
        if (practitionerId === lilian && isoWeekday === saturday && date > today) continue

        const isShortDay =
          isoWeekday === saturday || (practitionerId === otieno && isoWeekday === 3)
        const times = isShortDay ? ['09:15', '11:00'] : ['09:15', '11:00', '14:30']

        for (const time of times) {
          index++
          if (index % 3 === 0) continue

          const startsAt = clinicInstant(date, time)
          const isBusyNow = startsAt <= now && addMinutes(startsAt, 60) > now
          if (isBusyNow) continue

          const offered = ordinaryServices[practitionerId]
          diary.addIfFree({
            ...(startsAt < now ? pastVisit(startsAt, index) : { status: 'booked' }),
            patientId: regulars[(index * 7) % regulars.length].id,
            practitionerId,
            service: service(offered[index % offered.length]),
            startsAt,
          })
        }
      }
    }
  }

  function pastVisit(startsAt: Date, index: number): VisitState {
    if (index % 19 === 0) return { status: 'missed' }
    if (index % 23 === 0) return { status: 'cancelled' }
    const visit = finishedVisit(startsAt, index)
    return index % 29 === 0 ? { ...visit, status: 'to_pay', payment: 'none' } : visit
  }

  const sickDoctorDate = addSickDoctorDay()
  addLaserClash()
  addPatientsOfToday()
  addMissedWithoutNewBooking()
  addCourse()
  addOrdinaryDays(sickDoctorDate)
  return diary.bookings
}
