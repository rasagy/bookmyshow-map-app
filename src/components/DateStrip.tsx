import { useState } from 'react'
import { toDateKey } from '../utils/date'
import './DateStrip.css'

const part = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString('en-US', options).toUpperCase()

export default function DateStrip({
  selected,
  onSelect,
}: {
  selected: string
  onSelect: (date: string) => void
}) {
  const [dates] = useState(() => {
    const today = new Date()
    return Array.from(
      { length: 7 },
      (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i),
    )
  })

  return (
    <div className="date-strip" role="group" aria-label="Show date">
      {dates.map((date) => {
        const key = toDateKey(date)
        return (
          <button
            key={key}
            type="button"
            className="date-tile"
            aria-pressed={key === selected}
            onClick={() => onSelect(key)}
          >
            <span>{part(date, { weekday: 'short' })}</span>
            <strong>{date.getDate()}</strong>
            <span>{part(date, { month: 'short' })}</span>
          </button>
        )
      })}
    </div>
  )
}
