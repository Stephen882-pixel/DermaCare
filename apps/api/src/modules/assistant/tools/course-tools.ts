import { defineTool } from '@dermacare/assistant'
import { clinicInstant, formatTime, type CourseSessionDto } from '@dermacare/shared'
import { z } from 'zod'
import { getCoursePlan, planCourse, previewCourseDto } from '../../courses/index.ts'
import { describeTime } from './describe.ts'

const otherTimesShown = 3
const notBooked = 'waiting for approval, nothing is booked yet'

function describeSession({ startsAt, isFree, otherTimes }: CourseSessionDto) {
  if (isFree) return { time: describeTime(startsAt), isFree }
  const nearest = otherTimes.slice(0, otherTimesShown)
  return {
    time: describeTime(startsAt),
    isFree,
    freeThatDay: nearest.map((slot) => formatTime(new Date(slot.startsAt))),
  }
}

export const planCourseTool = defineTool({
  name: 'plan_course',
  description:
    'Prepare a plan for a course: a series of sessions of one treatment, always on the same weekday and time. It books nothing. Use it when the patient, the treatment, the number of sessions, the first day and the time are clear.',
  working: 'Working out the dates',
  input: z.object({
    patientId: z.int().positive(),
    practitionerId: z.int().positive(),
    serviceId: z.int().positive(),
    firstDate: z.iso.date().describe('Day of the first session, as YYYY-MM-DD'),
    time: z.iso.time({ precision: -1 }).describe('HH:MM'),
    sessions: z.int().describe('How many sessions'),
    gapWeeks: z
      .int()
      .optional()
      .describe('Weeks between sessions. Leave out for the shortest gap that is allowed'),
  }),
  run: async ({ firstDate, time, ...course }, { userId }) => {
    const firstSessionAt = clinicInstant(firstDate, time).toISOString()
    const data = previewCourseDto.parse({ ...course, firstSessionAt })
    const { plan, sessions } = await planCourse(userId, data)

    return {
      coursePlanId: plan.id,
      status: notBooked,
      patient: plan.patient.name,
      with: plan.practitioner.name,
      service: plan.service.name,
      weeksBetweenSessions: plan.gapWeeks,
      totalKes: plan.service.price * plan.sessions,
      summary: {
        sessions: sessions.length,
        freeAtThisTime: sessions.filter(({ isFree }) => isFree).length,
        needAnotherTime: sessions.filter(({ isFree }) => !isFree).length,
      },
      sessions: sessions.map(describeSession),
    }
  },
})

export const getCoursePlanTool = defineTool({
  name: 'get_course_plan',
  description: 'See whether the course of a plan that was made earlier is booked by now.',
  working: 'Opening the plan',
  input: z.object({ coursePlanId: z.int().positive() }),
  run: async ({ coursePlanId }) => {
    const { patient, service, course } = await getCoursePlan(coursePlanId)
    return {
      coursePlanId,
      patient: patient.name,
      service: service.name,
      status: course ? 'booked' : notBooked,
      bookedSessions: course?.sessions.map(({ startsAt }) => describeTime(startsAt)) ?? [],
    }
  },
})
