import type { PlaceType } from '../types'
import './FilterChips.css'

export interface FilterOption {
  key: PlaceType
  label: string
  dotColor: string
}

const OPTIONS: FilterOption[] = [
  { key: 'restaurant', label: 'Food', dotColor: 'var(--color-restaurant)' },
  { key: 'cafe', label: 'Cafes', dotColor: 'var(--color-cafe)' },
  { key: 'parking', label: 'Parking', dotColor: 'var(--color-parking)' },
]

export default function FilterChips({
  active,
  onToggle,
}: {
  active: Set<PlaceType>
  onToggle: (key: PlaceType) => void
}) {
  return (
    <div className="filter-chips" role="group" aria-label="Filter nearby places">
      {OPTIONS.map((opt) => {
        const isActive = active.has(opt.key)
        return (
          <button
            key={opt.key}
            type="button"
            className={`chip${isActive ? ' chip-active' : ''}`}
            onClick={() => onToggle(opt.key)}
            aria-pressed={isActive}
          >
            <span className="chip-dot" style={{ background: opt.dotColor }} />
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
