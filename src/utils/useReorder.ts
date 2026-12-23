import { useLayoutEffect, useRef, type RefObject } from 'react'

const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)' // --ease-in-out in theme.css

/**
 * Slides cards to their new places when the list order changes. The list must
 * be `position: relative` and every card needs a `data-theater-id`.
 */
export function useReorder(listRef: RefObject<HTMLElement | null>, order: string, enabled: boolean) {
  const lastTops = useRef(new Map<string, number>())
  const lastOrder = useRef(order)

  // Runs after every render, so the remembered positions stay current
  useLayoutEffect(() => {
    const changed = lastOrder.current !== order
    lastOrder.current = order
    const animate =
      changed && enabled && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

    listRef.current?.querySelectorAll<HTMLElement>('[data-theater-id]').forEach((card) => {
      const id = card.dataset.theaterId!
      const top = card.offsetTop
      const from = lastTops.current.get(id)
      lastTops.current.set(id, top)
      if (!animate || from === undefined || from === top) return
      card.animate(
        [{ transform: `translateY(${from - top}px)` }, { transform: 'none' }],
        { duration: 280, easing: EASE_IN_OUT },
      )
    })
  })
}
