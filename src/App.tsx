import { useEffect, useMemo, useState } from 'react'
import movie from './data/movie.json'
import theatersData from './data/theaters.json'
import placesData from './data/places.json'
import type { Place, PlaceType, Theater } from './types'
import { haversineKm, useUserLocation } from './utils/geolocation'
import Header from './components/Header'
import TheaterList from './components/TheaterList'
import MapView from './components/MapView'
import FilterChips from './components/FilterChips'
import { toDateKey } from './utils/date'
import './App.css'

const theaters = theatersData as Theater[]
const places = placesData as Place[]

export default function App() {
  const { coords, status, requestLocation } = useUserLocation()

  const sortedTheaters = useMemo<Theater[]>(() => {
    return theaters
      .map((t) => ({ ...t, distanceKm: haversineKm(coords, { lat: t.lat, lng: t.lng }) }))
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0))
  }, [coords])

  const [selectedTheaterId, setSelectedTheaterId] = useState<string | null>(null)
  const [activeFilters, setActiveFilters] = useState<Set<PlaceType>>(
    new Set(['restaurant', 'cafe', 'parking']),
  )
  const [expanded, setExpanded] = useState(false)
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()))
  const [hoveredTheaterId] = useState<string | null>(null)

  // Escape goes back to all theaters, unless it's meant for the About modal
  useEffect(() => {
    if (!selectedTheaterId) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
      setSelectedTheaterId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedTheaterId])

  const visiblePlaces = useMemo(() => {
    if (!selectedTheaterId) return []
    return places.filter(
      (p) => p.theaterId === selectedTheaterId && activeFilters.has(p.type),
    )
  }, [selectedTheaterId, activeFilters])

  const toggleFilter = (key: PlaceType) => {
    setActiveFilters((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className="app-shell">
      <Header movie={movie} />
      <main className="app-main">
        <TheaterList
          theaters={sortedTheaters}
          selectedId={selectedTheaterId}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onSelect={(id) => {
            setSelectedTheaterId(id)
            setExpanded(false)
          }}
          expanded={expanded}
          onToggleExpanded={() => setExpanded((e) => !e)}
          locationStatus={status}
          onRequestLocation={requestLocation}
        />
        <div className="map-pane">
          {selectedTheaterId && (
            <>
              <FilterChips active={activeFilters} onToggle={toggleFilter} />
              <button
                type="button"
                className="all-theaters"
                onClick={() => setSelectedTheaterId(null)}
              >
                All theaters
              </button>
            </>
          )}
          <MapView
            theaters={sortedTheaters}
            places={visiblePlaces}
            selectedTheaterId={selectedTheaterId}
            hoveredTheaterId={hoveredTheaterId}
            onSelectTheater={(id) => setSelectedTheaterId(id)}
            userCoords={status === 'granted' ? coords : null}
          />
        </div>
      </main>
    </div>
  )
}
