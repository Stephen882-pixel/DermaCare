import { createComponentImplementation, type ReactCatalogComponent } from '@a2ui/react'
import { Catalog } from '@a2ui/web_core'
import { clinicCatalog, clinicComponents } from '@dermacare/catalog'
import { describeSlot } from '@dermacare/shared'
import { Card } from '../../shared/ui/card.tsx'
import { FreeTimes } from '../appointments/free-times.tsx'
import { A2uiSurfaces, type SurfacesProps } from '../assistant/a2ui-surfaces.tsx'
import { UsableCard } from '../assistant/usable-card.tsx'
import { BillDetails } from '../bills/bill-details.tsx'
import { PaymentRequest } from '../bills/payment-request.tsx'
import { CoursePlanDetails } from '../courses/course-plan-details.tsx'
import { MessageDraft } from '../messages/message-draft.tsx'
import { WeekOverview } from '../overview/week-overview.tsx'
import { PatientForm } from '../patients/patient-form.tsx'
import { PatientOverview } from '../patients/patient-overview.tsx'
import { readKnownPatient } from '../patients/read-known-patient.ts'
import { PlanDetails } from '../plans/index.ts'
import { WaitingRoomNow } from '../today/waiting-room-now.tsx'

const views: Record<keyof typeof clinicComponents, ReactCatalogComponent> = {
  ChangePlan: createComponentImplementation(clinicComponents.ChangePlan, ({ props }) => (
    <PlanDetails id={String(props.planId)} heading="h3" />
  )),
  CoursePlan: createComponentImplementation(clinicComponents.CoursePlan, ({ props }) => (
    <CoursePlanDetails id={String(props.coursePlanId)} heading="h3" />
  )),
  BillCard: createComponentImplementation(clinicComponents.BillCard, ({ props }) => (
    <BillDetails id={String(props.billId)} />
  )),
  PaymentRequest: createComponentImplementation(clinicComponents.PaymentRequest, ({ props }) => (
    <PaymentRequest id={props.paymentRequestId} />
  )),
  PatientCard: createComponentImplementation(clinicComponents.PatientCard, ({ props }) => (
    <PatientOverview id={String(props.patientId)} />
  )),
  WaitingRoom: createComponentImplementation(clinicComponents.WaitingRoom, () => (
    <WaitingRoomNow />
  )),
  WeekChart: createComponentImplementation(clinicComponents.WeekChart, ({ props }) => (
    <WeekOverview monday={String(props.week)} />
  )),
  SlotPicker: createComponentImplementation(clinicComponents.SlotPicker, ({ props, context }) => {
    const { searchId } = props

    return (
      <UsableCard closedText="Ask again to see the times that are free now.">
        <FreeTimes
          searchId={searchId}
          onChoose={(slot) =>
            context.dispatchAction({
              event: {
                name: 'choose_time',
                userMessage: describeSlot(slot),
                context: {
                  searchId,
                  practitionerId: slot.practitioner.id,
                  startsAt: slot.startsAt,
                },
              },
            })
          }
        />
      </UsableCard>
    )
  }),
  MessageDraft: createComponentImplementation(
    clinicComponents.MessageDraft,
    ({ props, context }) => (
      <UsableCard closedText="This draft is closed. Ask again for a new one.">
        <MessageDraft
          bookingIds={props.bookingIds}
          text={typeof props.text === 'string' ? props.text : ''}
          onChange={props.setText}
          onSent={(messages) =>
            context.dispatchAction({
              event: {
                name: 'message_sent',
                userMessage: 'Sent the message',
                context: { messageIds: messages.map(({ id }) => id) },
              },
            })
          }
        />
      </UsableCard>
    ),
  ),
  PatientForm: createComponentImplementation(clinicComponents.PatientForm, ({ props, context }) => (
    <UsableCard closedText="This form is closed. Ask again for a new one.">
      <Card aria-label="New patient">
        <PatientForm
          known={readKnownPatient(props.patient)}
          onChange={props.setPatient}
          onSaved={({ id, name }) =>
            context.dispatchAction({
              event: {
                name: 'patient_registered',
                userMessage: `Registered ${name}`,
                context: { patientId: id },
              },
            })
          }
        />
      </Card>
    </UsableCard>
  )),
}

const catalog = new Catalog(clinicCatalog.id, '1.0', Object.values(views))

export default function ClinicCards(props: SurfacesProps) {
  return <A2uiSurfaces catalog={catalog} {...props} />
}
