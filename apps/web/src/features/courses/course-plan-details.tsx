import { Link } from 'react-router'
import { Card } from '../../shared/ui/card.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { CourseCard } from './course-card.tsx'
import { CourseDates } from './course-dates.tsx'
import { useCoursePlan } from './queries.ts'
import './course-plan-details.css'

type CoursePlanDetailsProps = { id: string; heading: 'h1' | 'h3'; hasPageTitle?: boolean }

export function CoursePlanDetails({ id, heading: Heading, hasPageTitle }: CoursePlanDetailsProps) {
  const coursePlan = useCoursePlan(id)
  if (coursePlan.error) return <ErrorMessage error={coursePlan.error} />
  if (!coursePlan.data) return <p>Loading the plan…</p>

  const { patient, practitioner, service, course, ...series } = coursePlan.data
  const title = `${series.sessions} sessions for ${patient.name}`
  const plan = {
    patientId: patient.id,
    practitionerId: practitioner.id,
    serviceId: service.id,
    ...series,
  }

  return (
    <div className="course-plan-details">
      {hasPageTitle && <title>{`${title} · DermaCare`}</title>}
      <header>
        <Heading>{title}</Heading>
        <p>
          {service.name} with {practitioner.name}, {series.gapWeeks} weeks apart.{' '}
          <Link to={`/patients/${patient.id}`}>Open the patient</Link>
        </p>
      </header>
      <p className="course-plan-status">
        {course ? 'Booked.' : 'Nothing is booked yet. This plan is waiting for approval.'}
      </p>
      {course ? (
        <CourseCard sessions={course.sessions} />
      ) : (
        <Card aria-label="Dates in this plan">
          <div className="course-plan-dates">
            <CourseDates key={id} plan={plan} price={service.price} planId={Number(id)} />
          </div>
        </Card>
      )}
    </div>
  )
}
