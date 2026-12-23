import { useEffect, useRef } from 'react'
import type { LocationStatus } from '../utils/geolocation'
import type { SelectedShow, Theater } from '../types'
import type { IntroState } from '../utils/useIntro'
import { useReorder } from '../utils/useReorder'
import { useSheetDrag } from '../utils/useSheetDrag'
import DateStrip from './DateStrip'
import TheaterCard from './TheaterCard'
import './TheaterList.css'

export default function TheaterList({
  theaters,
  selectedId,
  selectedDate,
  onSelectDate,
  selectedShow,
  onToggleShow,
  onSelect,
  onHover,
  favourites,
  onToggleFavourite,
  intro,
  expanded,
  setExpanded,
  locationStatus,
  onRequestLocation,
}: {
  theaters: Theater[]
  selectedId: string | null
  selectedDate: string
  onSelectDate: (date: string) => void
  selectedShow: SelectedShow | null
  onToggleShow: (theaterId: string, time: string) => void
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  favourites: Set<string>
  onToggleFavourite: (id: string) => void
  intro: IntroState
  expanded: boolean
  setExpanded: (next: boolean) => void
  locationStatus: LocationStatus
  onRequestLocation: () => void
}) {
  const listRef = useRef<HTMLDivElement>(null)
  const { panelRef, handlers } = useSheetDrag(expanded, setExpanded)
  useReorder(listRef, theaters.map((t) => t.id).join(), intro === 'done')

  useEffect(() => {
    // Wait for card details to finish folding (240ms), because that moves the cards
    const timer = setTimeout(() => {
      const list = listRef.current
      const card = list?.querySelector<HTMLElement>(`[data-theater-id="${selectedId}"]`)
      if (!list || !card) return
      const top = card.offsetTop - 4
      const isMobile = window.matchMedia('(max-width: 899px)').matches
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const isVisible =
        top >= list.scrollTop &&
        card.offsetTop + card.offsetHeight <= list.scrollTop + list.clientHeight
      if (isMobile || !isVisible) list.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' })
    }, 260)
    return () => clearTimeout(timer)
  }, [selectedId])

  return (
    <section
      ref={panelRef}
      className={`theater-list-panel${expanded ? ' expanded' : ''}`}
      {...handlers}
    >
      <div data-sheet-grip>
        <button
          type="button"
          className="sheet-handle"
          onClick={() => setExpanded(!expanded)}
          aria-label="Toggle theater list"
        >
          <span className="sheet-handle-bar" />
        </button>

        <DateStrip selected={selectedDate} onSelect={onSelectDate} />

        <div className="theater-list-heading">
          <div className="heading-row">
            <h2>Theaters near you</h2>
            <div className="showtime-legend">
              <span className="legend-available">AVAILABLE</span>
              <span className="legend-filling">FAST FILLING</span>
            </div>
          </div>
          <LocationNote status={locationStatus} onRequestLocation={onRequestLocation} />
        </div>
      </div>

      <div className="theater-list-scroll" ref={listRef} data-intro={intro}>
        {theaters.map((t, index) => (
          <TheaterCard
            key={t.id}
            index={index}
            theater={t}
            selectedDate={selectedDate}
            onHover={(isOver) => onHover(isOver ? t.id : null)}
            isSelected={t.id === selectedId}
            onSelect={() => onSelect(t.id)}
            isFavorite={favourites.has(t.id)}
            onToggleFavorite={() => onToggleFavourite(t.id)}
            selectedTime={selectedShow?.theaterId === t.id ? selectedShow.time : null}
            onToggleShow={(time) => onToggleShow(t.id, time)}
          />
        ))}
      </div>
    </section>
  )
}

function LocationNote({
  status,
  onRequestLocation,
}: {
  status: LocationStatus
  onRequestLocation: () => void
}) {
  if (status === 'granted') {
    return <p className="location-note ok">Sorted by distance from you</p>
  }
  if (status === 'far') {
    return (
      <p className="location-note">You're outside Bengaluru. Distances are from the city centre.</p>
    )
  }
  if (status === 'locating') {
    return <p className="location-note">Finding your location…</p>
  }
  if (status === 'denied' || status === 'unsupported') {
    return (
      <p className="location-note">
        Distances from city centre ·{' '}
        <button type="button" className="location-retry" onClick={onRequestLocation}>
          Use my location
        </button>
      </p>
    )
  }
  return null
}
