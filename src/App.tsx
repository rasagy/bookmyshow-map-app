import { useEffect, useMemo, useState } from 'react'
import movie from './data/movie.json'
import theatersData from './data/theaters.json'
import placesData from './data/places.json'
import type { Place, PlaceType, SelectedShow, Theater } from './types'
import { haversineKm, useUserLocation } from './utils/geolocation'
import Header from './components/Header'
import TheaterList from './components/TheaterList'
import MapView from './components/MapView'
import FilterChips from './components/FilterChips'
import { toDateKey } from './utils/date'
import { useIntro } from './utils/useIntro'
import './App.css'

const theaters = theatersData as Theater[]
const places = placesData as Place[]

const FAVOURITES_KEY = 'bms-map-favourites'

// Storage can be blocked or hold junk, and favourites aren't worth failing over
function loadFavourites(): Set<string> {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem(FAVOURITES_KEY) ?? '[]'))
  } catch {
    return new Set()
  }
}

export default function App() {
  const { coords, status, requestLocation } = useUserLocation()
  const { intro, start } = useIntro()

  const sortedTheaters = useMemo<Theater[]>(() => {
    return theaters
      .map((t) => ({ ...t, distanceKm: haversineKm(coords, { lat: t.lat, lng: t.lng }) }))
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0))
  }, [coords])

  const [selectedTheaterId, setSelectedTheaterId] = useState<string | null>(null)
  const [selectedShow, setSelectedShow] = useState<SelectedShow | null>(null)
  const [favourites, setFavourites] = useState(loadFavourites)
  const [activeFilters, setActiveFilters] = useState<Set<PlaceType>>(
    new Set(['restaurant', 'cafe', 'parking']),
  )
  const [expanded, setExpanded] = useState(false)
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()))
  const [hoveredTheaterId, setHoveredTheaterId] = useState<string | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(FAVOURITES_KEY, JSON.stringify([...favourites]))
    } catch {
      // Favourites then last only until the page is closed
    }
  }, [favourites])

  const toggleFavourite = (id: string) => {
    setFavourites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // A chosen showtime belongs to one theater, so changing theater clears it.
  // Only uses setters: MapView keeps the first onSelectTheater it was given.
  const selectTheater = (id: string | null) => {
    setSelectedTheaterId(id)
    setSelectedShow((show) => (show?.theaterId === id ? show : null))
  }

  // Escape goes back to all theaters, unless it's meant for the About modal
  useEffect(() => {
    if (!selectedTheaterId) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
      selectTheater(null)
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

  // Counts ignore the filters, so a chip says what turning it on would show
  const placeCounts = useMemo(() => {
    const counts: Record<PlaceType, number> = { restaurant: 0, cafe: 0, parking: 0 }
    places.forEach((p) => {
      if (p.theaterId === selectedTheaterId) counts[p.type]++
    })
    return counts
  }, [selectedTheaterId])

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
          onHover={setHoveredTheaterId}
          favourites={favourites}
          onToggleFavourite={toggleFavourite}
          intro={intro}
          selectedDate={selectedDate}
          onSelectDate={(date) => {
            setSelectedDate(date)
            setSelectedShow(null)
          }}
          selectedShow={selectedShow}
          onToggleShow={(theaterId, time) => {
            const isSame = selectedShow?.theaterId === theaterId && selectedShow.time === time
            setSelectedTheaterId(theaterId)
            setSelectedShow(isSame ? null : { theaterId, time })
            // On mobile the details would otherwise be below the screen
            setExpanded(true)
          }}
          onSelect={(id) => {
            selectTheater(id)
            setExpanded(false)
          }}
          expanded={expanded}
          setExpanded={setExpanded}
          locationStatus={status}
          onRequestLocation={requestLocation}
        />
        <div className="map-pane">
          {selectedTheaterId && (
            <>
              <FilterChips active={activeFilters} counts={placeCounts} onToggle={toggleFilter} />
              <button
                type="button"
                className="all-theaters"
                onClick={() => selectTheater(null)}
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
            onSelectTheater={selectTheater}
            userCoords={status === 'granted' ? coords : null}
            intro={intro}
            onReady={start}
          />
        </div>
      </main>
    </div>
  )
}
