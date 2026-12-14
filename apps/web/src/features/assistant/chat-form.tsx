import { useId, useState, type FormEvent } from 'react'
import { Icon } from '../../shared/ui/icon.tsx'
import type { AssistantApp } from './assistant-app.ts'

const maxLength = 2000

type ChatFormProps = Pick<AssistantApp, 'hint' | 'placeholder'> & {
  isAnswering: boolean
  onSend: (question: string) => void
  onStop: () => void
}

export function ChatForm({ hint, placeholder, isAnswering, onSend, onStop }: ChatFormProps) {
  const id = useId()
  const [text, setText] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (isAnswering || !text.trim()) return
    onSend(text.trim())
    setText('')
  }

  return (
    <form className="chat-form" onSubmit={submit}>
      <label htmlFor={id}>{hint}</label>
      <div>
        <input
          id={id}
          placeholder={placeholder}
          autoComplete="off"
          maxLength={maxLength}
          value={text}
          onChange={({ target }) => setText(target.value)}
        />
        {isAnswering ? (
          <button key="stop" type="button" aria-label="Stop" onClick={onStop}>
            <Icon name="stop" />
          </button>
        ) : (
          <button key="send" type="submit" aria-label="Send">
            <Icon name="arrow" />
          </button>
        )}
      </div>
    </form>
  )
}
