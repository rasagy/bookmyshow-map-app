import type { PlaceType } from '../types'
import MakiIcon from './MakiIcon'
import './FilterChips.css'

export interface FilterOption {
  key: PlaceType
  label: string
}

const OPTIONS: FilterOption[] = [
  { key: 'restaurant', label: 'Food' },
  { key: 'cafe', label: 'Cafes' },
  { key: 'parking', label: 'Parking' },
]

export default function FilterChips({
  active,
  counts,
  onToggle,
}: {
  active: Set<PlaceType>
  /** Places near the selected theater, whether or not they are shown */
  counts: Record<PlaceType, number>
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
            className={`chip chip-${opt.key}${isActive ? ' chip-active' : ''}`}
            onClick={() => onToggle(opt.key)}
            aria-pressed={isActive}
          >
            <MakiIcon name={opt.key} />
            {opt.label} <span className="chip-count">{counts[opt.key]}</span>
          </button>
        )
      })}
    </div>
  )
}
