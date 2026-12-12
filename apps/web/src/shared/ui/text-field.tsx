import { useId, type ComponentProps } from 'react'
import './text-field.css'

type TextFieldProps = ComponentProps<'input'> & { label: string; errors?: string[] }

export function TextField({ label, errors = [], ...props }: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const hasErrors = errors.length > 0

  return (
    <div className="text-field">
      <label htmlFor={id}>{label}</label>
      <input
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
