import type { AssistantApp } from '@dermacare/assistant-panel'
import { lazy } from 'react'
import { Link } from 'react-router'
import { request } from '../../shared/api.ts'
import { ClinicGreeting } from './clinic-greeting.tsx'

export const clinicApp: AssistantApp = {
  request,
  Greeting: ClinicGreeting,
  introduction:
    'I can look things up, book and cancel, check patients in, and prepare a plan for a course or when someone is away.',
  suggestions: [
    'Dr. Otieno is sick tomorrow, sort out his patients',
    'Book six laser sessions for Wanjiru Njoroge, on Saturdays at 10',
    'Can Daniel Maina go home?',
    'Who still has to pay?',
    'How was last week?',
  ],
  hint: 'It never gives medical advice. Do not enter details of real people.',
  placeholder: 'Ask or tell DermaCare',
  links: [
    { path: '/plans/', label: 'Open the plan' },
    { path: '/course-plans/', label: 'Open the plan' },
  ],
  Link,
  queriesToRefresh: ['slots'],
  Cards: lazy(() => import('./clinic-cards.tsx')),
}
