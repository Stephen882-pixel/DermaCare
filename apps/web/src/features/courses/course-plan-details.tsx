import { Link, useParams } from 'react-router'
import { Card } from '../../shared/ui/card.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { CourseCard } from './course-card.tsx'
import { CourseDates } from './course-dates.tsx'
import { useCoursePlan } from './queries.ts'
import './course-plan-page.css'

export function CoursePlanPage() {
  const coursePlan = useCoursePlan(useParams().id!)
  if (coursePlan.error) return <ErrorMessage error={coursePlan.error} />
  if (!coursePlan.data) return <p>Loading the plan…</p>

  const { id, patient, practitioner, service, course, ...series } = coursePlan.data
  const title = `${series.sessions} sessions for ${patient.name}`
  const plan = {
    patientId: patient.id,
    practitionerId: practitioner.id,
    serviceId: service.id,
    ...series,
  }

  return (
    <>
      <title>{`${title} · DermaCare`}</title>
      <header className="course-plan-header">
        <h1>{title}</h1>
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
            <CourseDates key={id} plan={plan} price={service.price} planId={id} />
          </div>
        </Card>
      )}
    </>
  )
}
