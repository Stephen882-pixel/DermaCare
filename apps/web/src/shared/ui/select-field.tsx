import { useId, type ComponentProps } from 'react'
import './text-field.css'

type SelectFieldProps = ComponentProps<'select'> & { label: string; errors?: string[] }

export function SelectField({ label, errors = [], ...props }: SelectFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const hasErrors = errors.length > 0

  return (
    <div className="text-field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        aria-invalid={hasErrors}
        aria-describedby={hasErrors ? errorId : undefined}
        {...props}
      />
      {hasErrors && (
        <p id={errorId} className="text-field-error">
          {errors.join('. ')}
        </p>
      )}
    </div>
  )
}
