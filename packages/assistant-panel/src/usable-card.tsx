import { createContext, useContext, type ReactNode } from 'react'

export type CardState = 'open' | 'waiting' | 'closed'

export const CardStateContext = createContext<CardState>('closed')

export function UsableCard({ children, closedText }: { children: ReactNode; closedText: string }) {
  const state = useContext(CardStateContext)
  if (state === 'closed') return <p>{closedText}</p>
  return <div inert={state === 'waiting'}>{children}</div>
}
