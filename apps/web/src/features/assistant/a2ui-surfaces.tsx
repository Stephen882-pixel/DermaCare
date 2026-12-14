import { A2uiSurface, createComponentImplementation, type ReactCatalogComponent } from '@a2ui/react'
import { Catalog, MessageProcessor, STRICT_VALIDATION } from '@a2ui/web_core'
import {
  clinicCatalog,
  clinicComponents,
  type ActionPayload,
  type AgentToRendererMessage,
} from '@dermacare/catalog'
import { describeSlot } from '@dermacare/shared'
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
  type RefObject,
} from 'react'
import { Card } from '../../shared/ui/card.tsx'
import { FreeTimes } from '../appointments/free-times.tsx'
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

export type CardState = 'open' | 'waiting' | 'closed'

const CardStateContext = createContext<CardState>('closed')

function UsableCard({ children, closedText }: { children: ReactNode; closedText: string }) {
  const state = useContext(CardStateContext)
  if (state === 'closed') return <p>{closedText}</p>
  return <div inert={state === 'waiting'}>{children}</div>
}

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

function createProcessor(messages: AgentToRendererMessage[]) {
  const processor = new MessageProcessor([catalog], undefined, {
    validationConfig: STRICT_VALIDATION,
    reportErrorsOnly: true,
    errorHandler: ({ error }) => console.error(error.message),
  })
  processor.processMessages(messages)
  return processor
}

export type OpenCard = Pick<MessageProcessor<ReactCatalogComponent>, 'getRendererDataModel'>

export type SurfacesProps = {
  messages: AgentToRendererMessage[]
  state: CardState
  onAction: (action: ActionPayload) => void
  openCardRef: RefObject<OpenCard | null>
}

export default function A2uiSurfaces({ messages, state, onAction, openCardRef }: SurfacesProps) {
  const processor = useMemo(() => createProcessor(messages), [messages])
  const surfaces = useMemo(() => [...processor.getSurfaces().values()], [processor])

  useEffect(() => {
    const subscriptions = surfaces.map((surface) => surface.onAction.subscribe(onAction))
    return () => subscriptions.forEach((subscription) => subscription.unsubscribe())
  }, [surfaces, onAction])

  useEffect(() => {
    if (state !== 'open') return
    openCardRef.current = processor
    return () => {
      openCardRef.current = null
    }
  }, [processor, state, openCardRef])

  return (
    <CardStateContext value={state}>
      {surfaces.map((surface) => (
        <A2uiSurface key={surface.id} surface={surface} />
      ))}
    </CardStateContext>
  )
}
