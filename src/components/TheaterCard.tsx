import type { Theater } from '../types'
import './TheaterCard.css'

export default function TheaterCard({
  theater,
  isSelected,
  onSelect,
}: {
  theater: Theater
  isSelected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      className={`theater-card${isSelected ? ' theater-card-selected' : ''}`}
      onClick={onSelect}
    >
      <div className="theater-card-top">
        <h3>{theater.name}</h3>
        {theater.distanceKm !== undefined && (
          <span className="theater-distance">{theater.distanceKm.toFixed(1)} km</span>
        )}
      </div>
      <div className="theater-area">{theater.area}</div>
      <div className="theater-showtimes">
        {theater.showtimes.map((t) => (
          <span key={t} className="showtime-pill">
            {t}
          </span>
        ))}
      </div>
      <div className="theater-price">{theater.priceRange}</div>
    </button>
  )
}
