import { useState } from 'react'
import movie from '../data/movie.json'
import placesData from '../data/places.json'
import type { Place, PlaceType, Theater } from '../types'
import { haversineKm, walkMinutes } from '../utils/geolocation'
import MakiIcon from './MakiIcon'
import './TheaterCard.css'

function splitChainName(name: string): { chain: string; rest: string } {
  const [first, ...others] = name.split(':')
  if (others.length === 0) {
    return { chain: '', rest: name }
  }
  return { chain: first.trim(), rest: others.join(':').trim() }
}

function chainInitials(chain: string): string {
  if (!chain) return '?'
  const letters = chain.replace(/[^A-Za-z]/g, '')
  return (letters.slice(0, 4) || chain.slice(0, 2)).toUpperCase()
}

type BookingStatus = 'available' | 'filling' | 'soldout'

const STATUS_LABELS: Record<BookingStatus, string> = {
  available: 'available',
  filling: 'filling fast',
  soldout: 'sold out',
}

function bookingStatus(key: string): BookingStatus {
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 97
  }
  const bucket = hash % 10
  if (bucket === 0) return 'soldout'
  if (bucket <= 2) return 'filling'
  return 'available'
}

const places = placesData as Place[]
const PLACE_TYPES: PlaceType[] = ['restaurant', 'cafe', 'parking']

/** The closest place of each type to this theater */
function nearestPlaces(theater: Theater): Place[] {
  return PLACE_TYPES.flatMap((type) =>
    places
      .filter((p) => p.theaterId === theater.id && p.type === type)
      .sort((a, b) => haversineKm(theater, a) - haversineKm(theater, b))
      .slice(0, 1),
  )
}

/** "9:45 PM" plus "2h 18m" is "12:03 AM" */
function endTime(start: string, duration: string): string {
  const [, hour, minute, half] = start.match(/(\d+):(\d+) (AM|PM)/)!
  const [, hours, minutes] = duration.match(/(\d+)h (\d+)m/)!
  const startMinutes = ((Number(hour) % 12) + (half === 'PM' ? 12 : 0)) * 60 + Number(minute)
  const end = (startMinutes + Number(hours) * 60 + Number(minutes)) % (24 * 60)
  const endHour = Math.floor(end / 60)
  const mm = String(end % 60).padStart(2, '0')
  return `${endHour % 12 || 12}:${mm} ${endHour < 12 ? 'AM' : 'PM'}`
}

export default function TheaterCard({
  theater,
  selectedDate,
  isSelected,
  onSelect,
  onHover,
  selectedTime,
  onToggleShow,
}: {
  theater: Theater
  selectedDate: string
  isSelected: boolean
  onSelect: () => void
  onHover: (isOver: boolean) => void
  selectedTime: string | null
  onToggleShow: (time: string) => void
}) {
  const [isFavorite, setIsFavorite] = useState(false)

  // Kept while the details fold away, so the text doesn't go blank
  const [shownTime, setShownTime] = useState(selectedTime)
  if (selectedTime && selectedTime !== shownTime) setShownTime(selectedTime)
  const isOpen = isSelected && selectedTime !== null

  const { chain } = splitChainName(theater.name)

  function handleFavorite(event: React.MouseEvent) {
    event.stopPropagation()
    setIsFavorite((prev) => !prev)
  }

  function handleShow(event: React.MouseEvent, time: string) {
    event.stopPropagation()
    onToggleShow(time)
  }

  function handleName(event: React.MouseEvent) {
    event.stopPropagation()
    onSelect()
  }

  return (
    <div
      className={`theater-card${isSelected ? ' theater-card-selected' : ''}`}
      data-theater-id={theater.id}
      onClick={onSelect}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
    >
      <div className="theater-card-header">
        <div className="theater-logo" data-chain={chain} aria-hidden="true">
          {chainInitials(chain)}
        </div>

        <div className="theater-heading">
          <h3>
            <button
              type="button"
              className="theater-name"
              title={theater.name}
              onClick={handleName}
            >
              {theater.name}
            </button>
          </h3>
          <div className="theater-meta">
            {theater.distanceKm !== undefined && (
              <>
                <span className="theater-distance">{theater.distanceKm.toFixed(1)} km</span>
                <span className="meta-sep">|</span>
              </>
            )}
            <span>{theater.priceRange.replace(' - ', '–')}</span>
            <span className="meta-sep">|</span>
            <span>Cancellation available</span>
          </div>
        </div>

        <button
          type="button"
          className={`favorite-btn${isFavorite ? ' favorite-btn-active' : ''}`}
          onClick={handleFavorite}
          aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          aria-pressed={isFavorite}
        >
          <svg viewBox="0 0 24 24" width="16" height="16">
            <path
              d="M12 20.5s-7.5-4.6-10-9.2C.5 8.1 2.1 4.8 5.3 4.1c2-.4 4 .5 5 2.2 1-1.7 3-2.6 5-2.2 3.2.7 4.8 4 3.3 7.2-2.5 4.6-10 9.2-10 9.2z"
              fill={isFavorite ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
        </button>
      </div>

      <div className="theater-showtimes">
        {theater.showtimes.map((t) => {
          const status = bookingStatus(`${theater.id}-${selectedDate}-${t}`)
          return (
            <button
              key={t}
              type="button"
              className={`showtime-pill showtime-${status}`}
              disabled={status === 'soldout'}
              aria-label={`${t}, ${STATUS_LABELS[status]}`}
              aria-pressed={t === selectedTime}
              onClick={(event) => handleShow(event, t)}
            >
              {t}
            </button>
          )
        })}
      </div>

      <div className="card-details" data-open={isOpen} inert={!isOpen}>
        <div>
          {shownTime && (
            <div className="card-details-body">
              <p className="end-time">Ends around {endTime(shownTime, movie.duration)}</p>
              <p className="nearby-title">Before or after</p>
              <ul className="nearby-list">
                {nearestPlaces(theater).map((place) => (
                  <li key={place.id}>
                    <span className={`nearby-icon nearby-${place.type}`}>
                      <MakiIcon name={place.type} />
                    </span>
                    <span className="nearby-name">{place.name}</span>
                    <span>{walkMinutes(theater, place)} min</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
