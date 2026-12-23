import { useRef, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react'

const SHEET_PEEK = 208 // keep in sync with --sheet-peek in theme.css
const RUBBER = 0.2 // past either end, the sheet moves 20% as far as the finger
const RUBBER_MAX = 24 // px, matches the solid shadow under the sheet in TheaterList.css
const FLICK = 0.4 // px per ms

const isMobile = () => window.matchMedia('(max-width: 899px)').matches

function rubberBand(y: number, max: number) {
  if (y < 0) return Math.max(-RUBBER_MAX, y * RUBBER)
  if (y > max) return max + Math.min(RUBBER_MAX, (y - max) * RUBBER)
  return y
}

/** Spread `handlers` on the sheet's <section> and pass it `panelRef`. */
export function useSheetDrag(expanded: boolean, setExpanded: (next: boolean) => void) {
  const panelRef = useRef<HTMLElement>(null)
  const suppressClick = useRef(false)

  const onPointerDown = (down: ReactPointerEvent) => {
    suppressClick.current = false
    const panel = panelRef.current
    if (!panel || !down.isPrimary || !isMobile()) return
    // Expanded: only the grip drags, so the list can scroll. Collapsed: anywhere.
    if (expanded && !(down.target as Element).closest('[data-sheet-grip]')) return

    const max = panel.offsetHeight - SHEET_PEEK
    const base = expanded ? 0 : max
    let moved = false
    let velocity = 0
    let lastY = down.clientY
    let lastT = down.timeStamp

    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== down.pointerId) return
      const dy = e.clientY - down.clientY
      if (!moved) {
        if (Math.abs(dy) < 6) return
        moved = true
        panel.style.transition = 'none'
      }
      velocity = (e.clientY - lastY) / Math.max(1, e.timeStamp - lastT)
      lastY = e.clientY
      lastT = e.timeStamp
      panel.style.transform = `translateY(${rubberBand(base + dy, max)}px)`
    }

    const onEnd = (e: PointerEvent) => {
      if (e.pointerId !== down.pointerId) return
      listeners.abort()
      if (!moved) return
      suppressClick.current = true
      // Hand back to the CSS classes, which animate to the nearest end
      panel.style.transition = ''
      panel.style.transform = ''
      // Holding still before letting go cancels the flick
      const flicked = Math.abs(velocity) > FLICK && e.timeStamp - lastT < 80
      const y = base + e.clientY - down.clientY
      setExpanded(flicked ? velocity < 0 : y < max / 2)
    }

    // On window, so a fast drag that leaves the sheet is still followed
    const listeners = new AbortController()
    const { signal } = listeners
    window.addEventListener('pointermove', onMove, { signal })
    window.addEventListener('pointerup', onEnd, { signal })
    window.addEventListener('pointercancel', onEnd, { signal })
  }

  // A drag that started on a card must not also select it
  const onClickCapture = (e: MouseEvent) => {
    if (!suppressClick.current) return
    suppressClick.current = false
    e.preventDefault()
    e.stopPropagation()
  }

  return { panelRef, handlers: { onPointerDown, onClickCapture } }
}
