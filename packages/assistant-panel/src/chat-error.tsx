export function ChatError({ error }: { error: Error | null }) {
  return (
    error && (
      <p role="alert" className="chat-error">
        {error.message}
      </p>
    )
  )
}
