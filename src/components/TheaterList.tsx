import type { LocationStatus } from '../utils/geolocation'
import type { SelectedShow, Theater } from '../types'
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
  expanded,
  onToggleExpanded,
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
  expanded: boolean
  onToggleExpanded: () => void
  locationStatus: LocationStatus
  onRequestLocation: () => void
}) {
  return (
    <section className={`theater-list-panel${expanded ? ' expanded' : ''}`}>
      <button type="button" className="sheet-handle" onClick={onToggleExpanded} aria-label="Toggle theater list">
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

      <div className="theater-list-scroll">
        {theaters.map((t) => (
          <TheaterCard
            key={t.id}
            theater={t}
            selectedDate={selectedDate}
            isSelected={t.id === selectedId}
            onSelect={() => onSelect(t.id)}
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
