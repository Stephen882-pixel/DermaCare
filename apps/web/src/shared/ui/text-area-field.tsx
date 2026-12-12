import { useId, type ComponentProps } from 'react'
import './text-field.css'

type TextAreaFieldProps = ComponentProps<'textarea'> & { label: string }

export function TextAreaField({ label, ...props }: TextAreaFieldProps) {
  const id = useId()

  return (
    <div className="text-field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} {...props} />
    </div>
  )
}
