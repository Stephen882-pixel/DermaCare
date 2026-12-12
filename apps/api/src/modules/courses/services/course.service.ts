import createError, { isHttpError } from 'http-errors'
import { sequelize } from '../../../database/sequelize.ts'
import { addDays, addMinutes, clinicDay } from '../../../shared/clinic-time.ts'
import { recordActivity } from '../../activity/index.ts'
import {
  createBooking,
  explainOverlap,
  findSlots,
  listAppointments,
  type SlotDto,
} from '../../appointments/index.ts'
import { getPatient } from '../../patients/index.ts'
import { getPractitioner } from '../../practitioners/index.ts'
import type { BookCourseDto } from '../dtos/book-course.dto.ts'
import type { CoursePreviewDto, CourseSessionDto } from '../dtos/course-preview.dto.ts'
import { toCourseDto } from '../dtos/course.dto.ts'
import type { PreviewCourseDto } from '../dtos/preview-course.dto.ts'
import * as courseRepository from '../repositories/course.repository.ts'

const minutesPerWeek = 7 * 24 * 60

async function getSmallestGap(practitionerId: number, serviceId: number) {
  const practitioner = await getPractitioner(practitionerId)
  const service = practitioner.services.find(({ id }) => id === serviceId)

  if (!service) throw createError(400, `${practitioner.name} does not offer this service`)
  if (!service.minGapDays) throw createError(400, `${service.name} is not given as a course`)
  return service.minGapDays
}

function sortByDistance(slots: SlotDto[], wanted: Date) {
  const distance = ({ startsAt }: SlotDto) =>
    Math.abs(new Date(startsAt).getTime() - wanted.getTime())
  return slots.sort((a, b) => distance(a) - distance(b))
}

export async function previewCourse(data: PreviewCourseDto): Promise<CoursePreviewDto> {
  const { patientId, practitionerId, serviceId, firstSessionAt } = data
  await getPatient(patientId)

  const minGapDays = await getSmallestGap(practitionerId, serviceId)
  const gapWeeks = data.gapWeeks ?? Math.ceil(minGapDays / 7)
  if (gapWeeks * 7 < minGapDays) {
    throw createError(400, `Sessions must be at least ${minGapDays} days apart`)
  }

  const sessions: CourseSessionDto[] = []
  for (let index = 0; index < data.sessions; index++) {
    const wanted = addMinutes(firstSessionAt, index * gapWeeks * minutesPerWeek)
    const { date } = clinicDay(wanted)
    const slots = await findSlots({ serviceId, practitionerId, patientId, from: date, to: date })

    const startsAt = wanted.toISOString()
    const isFree = slots.some((slot) => slot.startsAt === startsAt)
    sessions.push({ startsAt, isFree, otherTimes: isFree ? [] : sortByDistance(slots, wanted) })
  }
  return { sessions }
}

function checkGaps(startTimes: Date[], minGapDays: number) {
  const dates = startTimes.map((time) => clinicDay(time).date)
  const isTooSoon = dates.some((date, i) => i > 0 && date < addDays(dates[i - 1], minGapDays))
  if (isTooSoon) throw createError(400, `Sessions must be at least ${minGapDays} days apart`)
}

export async function bookCourse(userId: number, { startTimes, ...booking }: BookCourseDto) {
  const { patientId, practitionerId, serviceId } = booking
  await getPatient(patientId)
  checkGaps(startTimes, await getSmallestGap(practitionerId, serviceId))

  const courseId = await sequelize.transaction(async (transaction) => {
    const course = await courseRepository.createCourse({ patientId, serviceId }, transaction)

    for (const [index, startsAt] of startTimes.entries()) {
      try {
        await createBooking(userId, { ...booking, startsAt, courseId: course.id }, transaction)
      } catch (error) {
        const reason = explainOverlap(error)
        if (!isHttpError(reason)) throw reason
        throw createError(reason.status, `Session ${index + 1}: ${reason.message}`)
      }
    }

    await recordActivity(userId, 'course.booked', { courseId: course.id }, transaction)
    return course.id
  })
  return getCourse(courseId)
}

export async function getCourse(id: number) {
  const course = await courseRepository.findCourseById(id)
  if (!course) throw createError(404, 'Course not found')
  return toCourseDto(course, await listAppointments({ courseId: id }))
}
