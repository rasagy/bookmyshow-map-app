import { useState } from 'react'
import type { Theater } from '../types'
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

export default function TheaterCard({
  theater,
  selectedDate,
  isSelected,
  onSelect,
}: {
  theater: Theater
  selectedDate: string
  isSelected: boolean
  onSelect: () => void
}) {
  const [isFavorite, setIsFavorite] = useState(false)

  const { chain } = splitChainName(theater.name)

  function handleFavorite(event: React.MouseEvent) {
    event.stopPropagation()
    setIsFavorite((prev) => !prev)
  }

  function handleName(event: React.MouseEvent) {
    event.stopPropagation()
    onSelect()
  }

  return (
    <div
      className={`theater-card${isSelected ? ' theater-card-selected' : ''}`}
      onClick={onSelect}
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
            >
              {t}
            </button>
          )
        })}
      </div>
    </div>
  )
}
