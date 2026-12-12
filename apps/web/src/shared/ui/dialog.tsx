import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button } from './button.tsx'
import './dialog.css'

type DialogProps = { title: string; onClose: () => void; children: ReactNode }

export function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (ref.current?.open) return
    ref.current?.showModal()
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  }, [])

  const close = () => ref.current?.close()

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={({ target, currentTarget }) => target === currentTarget && close()}
    >
      <div className="dialog-content">
        <header>
          <h2 id={titleId}>{title}</h2>
          <Button onClick={close}>Close</Button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
