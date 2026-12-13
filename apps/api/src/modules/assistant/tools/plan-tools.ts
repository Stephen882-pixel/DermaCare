import {
  clinicDay,
  type PlanChangeDto,
  type PlanDto,
  type PlanStatus,
  type PlanTimeDto,
} from '@dermacare/shared'
import { z } from 'zod'
import { getPlan, planAbsence, planAbsenceDto } from '../../plans/index.ts'
import { describeTime } from './describe.ts'
import { defineTool } from './tool.ts'

const statusNames: Record<PlanStatus, string> = {
  open: 'waiting for approval, nothing has changed yet',
  done: 'carried out: everyone is moved and the messages are sent',
  cancelled: 'cancelled, nobody was moved',
  outdated: 'outdated, because something changed after it was made',
  undone: 'undone, everyone is back',
}

const dayOf = (time: PlanTimeDto) => clinicDay(new Date(time.startsAt)).date

function countChanges(changes: PlanChangeDto[]) {
  const placed = changes.flatMap((change) => (change.to ? { ...change, to: change.to } : []))
  const sameDay = placed.filter(({ from, to }) => dayOf(from) === dayOf(to))
  const otherDay = placed.filter(({ from, to }) => dayOf(from) !== dayOf(to))

  return {
    patients: changes.length,
    keepTheirDayAndTime: sameDay.filter(({ from, to }) => from.startsAt === to.startsAt).length,
    keepTheirDayAtAnotherTime: sameDay
      .filter(({ from, to }) => from.startsAt !== to.startsAt)
      .map(({ patient }) => patient.name),
    moveToAnotherDay: otherDay.map(
      ({ patient, to }) => `${patient.name}: ${describeTime(to.startsAt)}`,
    ),
    noNewTime: changes.filter(({ to }) => !to).map(({ patient }) => patient.name),
  }
}

function describePlan({ id, status, absence, changes }: PlanDto) {
  return {
    planId: id,
    status: statusNames[status],
    away: `${absence.reason}, ${absence.from} to ${absence.to}`,
    summary: countChanges(changes),
    changes: changes.map(({ patient, service, from, to, reason }) => ({
      patient: patient.name,
      service: service.name,
      from: `${describeTime(from.startsAt)} with ${from.practitioner.name}`,
      to: to ? `${describeTime(to.startsAt)} with ${to.practitioner.name}` : 'no new time yet',
      reason,
    })),
  }
}

export const planAbsenceTool = defineTool({
  name: 'plan_absence',
  description:
    'Prepare a plan when a practitioner is sick or on leave: it finds every patient in that time a new time. It changes nothing. Use it right away when it is clear who is away and on which days. When the days are not clear, ask: never assume how long someone is away.',
  working: 'Making a plan',
  input: z.object({
    practitionerId: z.int().positive(),
    from: z.string().describe('First day away, as YYYY-MM-DD'),
    to: z.string().describe('Last day away, as YYYY-MM-DD. Same as "from" for one day'),
    reason: z.enum(['sick', 'leave']),
  }),
  run: async ({ practitionerId, ...absence }, { userId }) =>
    describePlan(await planAbsence(userId, practitionerId, planAbsenceDto.parse(absence))),
})

export const getPlanTool = defineTool({
  name: 'get_plan',
  description:
    'See how a plan for someone who is away looks now, and whether it was carried out. Not for courses.',
  working: 'Opening the plan',
  input: z.object({ planId: z.int().positive() }),
  run: async ({ planId }) => describePlan(await getPlan(planId)),
})
