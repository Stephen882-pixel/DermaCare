import { useId, useState, type FormEvent } from 'react'
import { Icon } from '../../shared/ui/icon.tsx'

const maxLength = 2000

type ChatFormProps = {
  isAnswering: boolean
  onSend: (question: string) => void
  onStop: () => void
}

export function ChatForm({ isAnswering, onSend, onStop }: ChatFormProps) {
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
      <label htmlFor={id}>
        It never gives medical advice. Do not enter details of real people.
      </label>
      <div>
        <input
          id={id}
          placeholder="Ask or tell DermaCare"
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
