import { useId, type ComponentProps } from 'react'
import './text-field.css'

type SelectFieldProps = ComponentProps<'select'> & { label: string }

export function SelectField({ label, ...props }: SelectFieldProps) {
  const id = useId()

  return (
    <div className="text-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} {...props} />
    </div>
  )
}
