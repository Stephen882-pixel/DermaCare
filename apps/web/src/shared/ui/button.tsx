import type { ComponentProps } from 'react'
import './button.css'

type ButtonProps = ComponentProps<'button'> & { variant?: 'main' | 'plain' }

export function Button({ variant = 'plain', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={`button button-${variant}`} {...props} />
}
