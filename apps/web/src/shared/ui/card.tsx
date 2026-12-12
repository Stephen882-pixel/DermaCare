import type { ComponentProps } from 'react'
import './card.css'

export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return <section className={`card ${className}`} {...props} />
}
