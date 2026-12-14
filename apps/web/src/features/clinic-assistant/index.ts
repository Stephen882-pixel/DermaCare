import { lazy } from 'react'
import type { AssistantApp } from '../assistant/index.ts'

export const clinicApp: AssistantApp = {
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
  queriesToRefresh: ['slots'],
  Cards: lazy(() => import('./clinic-cards.tsx')),
}
