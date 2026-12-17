import { useEffect, useRef, useState } from 'react'

// The browser turns speech into text. Chrome has it; Firefox does not.
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}

const browser = globalThis as unknown as Record<string, (new () => Recognition) | undefined>

const problems: Partial<Record<SpeechRecognitionErrorCode, string>> = {
  'not-allowed': 'Allow the microphone to talk to the assistant.',
  'audio-capture': 'No microphone was found.',
  'no-speech': 'Nothing was heard. Try again.',
  network: 'This browser cannot turn speech into text. Try Chrome.',
}

export function useDictation() {
  const Recognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
  const recognition = useRef<Recognition>(null)
  const [isListening, setListening] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => () => recognition.current?.abort(), [])

  function start(onHeard: (words: string) => void) {
    if (!Recognition) return
    const listener = new Recognition()
    listener.lang = 'en-KE'
    listener.continuous = true
    listener.interimResults = true
    listener.onresult = ({ results }) =>
      onHeard(Array.from(results, (result) => result[0].transcript).join(''))
    listener.onerror = ({ error }) => {
      if (error !== 'aborted') setProblem(problems[error] ?? 'The microphone stopped. Try again.')
    }
    listener.onend = () => setListening(false)
    listener.start()
    recognition.current = listener
    setProblem('')
    setListening(true)
  }

  // What was heard so far is already in the field, so the rest can go.
  function stop() {
    if (!recognition.current) return
    recognition.current.onresult = null
    recognition.current.abort()
  }

  return { canListen: Boolean(Recognition), isListening, problem, start, stop }
}
