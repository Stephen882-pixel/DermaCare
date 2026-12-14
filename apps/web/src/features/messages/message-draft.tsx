import { formatPhone, type MessageDto } from '@dermacare/shared'
import type { FormEvent } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { Card } from '../../shared/ui/card.tsx'
import { ErrorMessage } from '../../shared/ui/error-message.tsx'
import { TextAreaField } from '../../shared/ui/text-area-field.tsx'
import { useRecipients, useSendToSeveral } from './queries.ts'
import './message-form.css'

type MessageDraftProps = {
  bookingIds: number[]
  text: string
  onChange: (text: string) => void
  onSent: (messages: MessageDto[]) => void
}

export function MessageDraft({ bookingIds, text, onChange, onSent }: MessageDraftProps) {
  const recipients = useRecipients(bookingIds)
  const send = useSendToSeveral()

  if (recipients.error) return <ErrorMessage error={recipients.error} />
  if (!recipients.data) return <p>Loading the patients…</p>

  const count = recipients.data.length
  const name = count === 1 ? recipients.data[0].patient.name : `${count} patients`

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const written = String(new FormData(event.currentTarget).get('text'))
    send.mutate({ appointmentIds: bookingIds, text: written }, { onSuccess: onSent })
  }

  return (
    <Card aria-label="Message">
      <form className="message-form" onSubmit={submit}>
        <h3>Message to {name}</h3>
        <p>
          {recipients.data
            .map(({ patient, phone }) => `${patient.name} (${formatPhone(phone)})`)
            .join(', ')}
        </p>
        <TextAreaField
          label="Text"
          name="text"
          rows={5}
          maxLength={320}
          required
          defaultValue={text}
          onChange={({ target }) => onChange(target.value)}
        />
        <p>Simulated: nothing leaves this app.</p>
        <ErrorMessage error={send.error} />
        <Button type="submit" variant="main" disabled={send.isPending || send.isSuccess}>
          Send to {name}
        </Button>
      </form>
    </Card>
  )
}
