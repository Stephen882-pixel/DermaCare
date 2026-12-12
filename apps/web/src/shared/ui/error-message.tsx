import './error-message.css'

export function ErrorMessage({ error }: { error: Error | null }) {
  return (
    error && (
      <p role="alert" className="error-message">
        {error.message}
      </p>
    )
  )
}
