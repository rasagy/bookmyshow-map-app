import { useState } from 'react'
import type { Theater } from '../types'
import movie from '../data/movie.json'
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

const languageTag = movie.language.split(',')[0].trim().slice(0, 3).toUpperCase()

type BookingStatus = 'available' | 'filling' | 'soldout'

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

  const { chain, rest } = splitChainName(theater.name)

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect()
    }
  }

  function handleFavorite(event: React.MouseEvent) {
    event.stopPropagation()
    setIsFavorite((prev) => !prev)
  }

  return (
    <div
      role="button"
      tabIndex={0}
      className={`theater-card${isSelected ? ' theater-card-selected' : ''}`}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
    >
      <div className="theater-card-header">
        <div className="theater-logo" aria-hidden="true">
          {chainInitials(chain)}
        </div>

        <div className="theater-heading">
          <div className="theater-name-row">
            <h3>
              {chain && <span className="theater-chain">{chain}: </span>}
              {rest}
            </h3>
            <span className="info-icon" title={`${theater.area}, Bengaluru`}>
              ⓘ
            </span>
          </div>
          <div className="theater-meta">
            {theater.distanceKm !== undefined && (
              <span className="theater-distance">{theater.distanceKm.toFixed(1)} km</span>
            )}
            <span className="meta-dot">·</span>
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

      <div className="theater-actions-row">
        <span className="action-chip price-chip">
          <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
            <path
              d="M6 4h10M6 9h10M8 4c3 2 3 5 0 7m-2 0h10l-7 7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          {theater.priceRange}
        </span>
      </div>

      <div className="theater-showtimes">
        {theater.showtimes.map((t) => {
          const status = bookingStatus(`${theater.id}-${selectedDate}-${t}`)
          return (
            <span key={t} className={`showtime-pill showtime-${status}`}>
              <span className="showtime-time">{t}</span>
              <span className="showtime-lang">{languageTag}</span>
            </span>
          )
        })}
      </div>
    </div>
  )
}
