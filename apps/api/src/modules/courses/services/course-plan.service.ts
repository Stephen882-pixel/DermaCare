import { clinicDay, formatShortDate, formatWeekday } from '@dermacare/shared'
import createError from 'http-errors'
import { sequelize } from '../../../database/sequelize.ts'
import { recordActivity } from '../../activity/index.ts'
import { toCoursePlanDto } from '../dtos/course-plan.dto.ts'
import type { PreviewCourseDto } from '../dtos/preview-course.dto.ts'
import * as coursePlanRepository from '../repositories/course-plan.repository.ts'
import { createCourse, getCourse, listWantedTimes, previewCourse } from './course.service.ts'

const dayOf = (time: Date | string) => clinicDay(new Date(time)).date

export async function planCourse(userId: number, data: PreviewCourseDto) {
  const { gapWeeks, sessions } = await previewCourse(data)
  const fullDay = sessions.find(({ isFree, otherTimes }) => !isFree && otherTimes.length === 0)
  if (fullDay) {
    const date = dayOf(fullDay.startsAt)
    const day = `${formatWeekday(date)} ${formatShortDate(date)}`
    throw createError(409, `Nothing is free on ${day}. Choose another first day`)
  }

  const id = await sequelize.transaction(async (transaction) => {
    const plan = await coursePlanRepository.createCoursePlan({ ...data, gapWeeks }, transaction)
    await recordActivity(userId, 'course.planned', { coursePlanId: plan.id }, transaction)
    return plan.id
  })
  return { plan: await getCoursePlan(id), sessions }
}

export async function getCoursePlan(id: number) {
  const plan = await coursePlanRepository.findCoursePlanById(id)
  if (!plan) throw createError(404, 'Plan not found')
  return toCoursePlanDto(plan, plan.courseId ? await getCourse(plan.courseId) : null)
}

export async function bookCoursePlan(userId: number, id: number, startTimes: Date[]) {
  await sequelize.transaction(async (transaction) => {
    const plan = await coursePlanRepository.lockCoursePlan(id, transaction)
    if (!plan) throw createError(404, 'Plan not found')
    if (plan.courseId) throw createError(409, 'This course is already booked')

    const plannedDays = listWantedTimes(plan).map(dayOf)
    if (startTimes.map(dayOf).join() !== plannedDays.join()) {
      throw createError(400, 'These are not the days of this plan')
    }

    const { patientId, practitionerId, serviceId } = plan
    const data = { patientId, practitionerId, serviceId, startTimes }
    const courseId = await createCourse(userId, data, transaction)
    await plan.update({ courseId }, { transaction })
  })
  return getCoursePlan(id)
}
