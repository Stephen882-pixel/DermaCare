import type { ComponentProps } from 'react'
import './pill.css'

type PillProps = ComponentProps<'button'> & { isPressed: boolean }

export function Pill({ isPressed, ...props }: PillProps) {
  return <button type="button" className="pill" aria-pressed={isPressed} {...props} />
}
