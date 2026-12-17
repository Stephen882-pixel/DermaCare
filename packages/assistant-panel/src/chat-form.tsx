import { useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Icon } from './icon.tsx'
import type { AssistantApp } from './assistant-app.ts'
import { useDictation } from './use-dictation.ts'

const maxLength = 2000

type ChatFormProps = Pick<AssistantApp, 'hint' | 'placeholder'> & {
  isAnswering: boolean
  onSend: (question: string) => void
  onStop: () => void
}

export function ChatForm({ hint, placeholder, isAnswering, onSend, onStop }: ChatFormProps) {
  const id = useId()
  const [text, setText] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const dictation = useDictation()

  useLayoutEffect(() => {
    const { current } = field
    if (!current) return
    current.style.height = 'auto'
    current.style.height = `${current.scrollHeight + current.offsetHeight - current.clientHeight}px`
  }, [text])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (isAnswering || !text.trim()) return
    dictation.stop()
    onSend(text.trim())
    setText('')
  }

  function listen() {
    const typed = text.trim()
    dictation.start((words) => setText(`${typed} ${words.trim()}`.trim().slice(0, maxLength)))
  }

  return (
    <form className="chat-form" onSubmit={submit}>
      <label htmlFor={id}>{hint}</label>
      <div>
        <textarea
          ref={field}
          id={id}
          rows={1}
          placeholder={dictation.isListening ? 'Listening…' : placeholder}
          autoComplete="off"
          maxLength={maxLength}
          readOnly={dictation.isListening}
          value={text}
          onChange={({ target }) => setText(target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey) return
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }}
        />
        {dictation.canListen && (
          <button
            type="button"
            className="chat-mic"
            aria-label="Speak"
            aria-pressed={dictation.isListening}
            onClick={dictation.isListening ? dictation.stop : listen}
          >
            <Icon name="mic" />
          </button>
        )}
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
      {dictation.problem && <p role="alert">{dictation.problem}</p>}
    </form>
  )
}
