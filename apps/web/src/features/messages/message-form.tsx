import type { FormEvent } from 'react'
import { formatPhone } from '../../shared/format-phone.ts'
import { Button } from '../../shared/ui/button.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { TextAreaField } from '../../shared/ui/text-area-field.tsx'
import { useMessageDraft, useSendMessage } from './queries.ts'
import './message-form.css'

export function MessageForm({ appointmentId }: { appointmentId: number }) {
  const draft = useMessageDraft(appointmentId)
  const send = useSendMessage(appointmentId)

  if (draft.error) return <ErrorMessage error={draft.error} />
  if (!draft.data) return <p>Writing the message…</p>
  if (send.data) return <p role="status">Sent to {formatPhone(send.data.phone)}.</p>

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    send.mutate(String(new FormData(event.currentTarget).get('text')))
  }

  return (
    <form className="message-form" onSubmit={submit}>
      <TextAreaField
        label={`Message to ${formatPhone(draft.data.phone)}`}
        name="text"
        rows={4}
        maxLength={320}
        required
        defaultValue={draft.data.text}
      />
      <p>Simulated: nothing leaves this app.</p>
      <ErrorMessage error={send.error} />
      <Button type="submit" variant="main" disabled={send.isPending}>
        Send message
      </Button>
    </form>
  )
}
