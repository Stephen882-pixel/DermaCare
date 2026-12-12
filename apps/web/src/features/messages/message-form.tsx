import type { FormEvent } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { useMessageDraft, useSendMessage } from './queries.ts'
import './message-form.css'

export function MessageForm({ appointmentId }: { appointmentId: number }) {
  const draft = useMessageDraft(appointmentId)
  const send = useSendMessage(appointmentId)

  if (draft.error) return <ErrorMessage error={draft.error} />
  if (!draft.data) return <p>Writing the message…</p>
  if (send.data) return <p role="status">Sent to {send.data.phone}.</p>

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    send.mutate(String(new FormData(event.currentTarget).get('text')))
  }

  return (
    <form className="message-form" onSubmit={submit}>
      <label>
        <span>Message to {draft.data.phone}</span>
        <textarea name="text" rows={4} maxLength={320} required defaultValue={draft.data.text} />
      </label>
      <p>Simulated: nothing leaves this app.</p>
      <ErrorMessage error={send.error} />
      <Button type="submit" variant="main" disabled={send.isPending}>
        Send message
      </Button>
    </form>
  )
}
