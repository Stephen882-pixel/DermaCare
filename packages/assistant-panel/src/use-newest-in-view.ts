import { useEffect, type RefObject } from 'react'

const userActions = ['wheel', 'touchmove', 'pointerdown', 'keydown']

export function useNewestInView(list: RefObject<HTMLElement | null>, newest: unknown) {
  useEffect(() => {
    const element = list.current!
    const turns = [...element.querySelectorAll<HTMLElement>('.chat-turn')]
    const newestTurn = turns.pop()
    if (!newestTurn) return

    // Cards in earlier turns load late and push the newest turn down.
    const observer = new ResizeObserver(() => {
      element.scrollTo({ top: newestTurn.offsetTop - element.offsetTop })
    })
    for (const turn of [newestTurn, ...turns]) observer.observe(turn)

    const stop = () => observer.disconnect()
    for (const action of userActions) element.addEventListener(action, stop, { passive: true })
    return () => {
      stop()
      for (const action of userActions) element.removeEventListener(action, stop)
    }
  }, [list, newest])
}
