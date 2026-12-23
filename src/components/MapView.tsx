import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// Vite doesn't statically discover the worker file maplibre-gl loads at runtime,
// so it gets dropped from the production build unless we import + register it explicitly.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { useEffect, useRef } from 'react'
import type { IntroState } from '../utils/useIntro'
import { MAKI } from '../icons'
import type { Place, Theater } from '../types'
import type { Coords } from '../utils/geolocation'
import { BENGALURU_CENTER, haversineKm, walkMinutes } from '../utils/geolocation'
import './MapView.css'

maplibregl.setWorkerUrl(maplibreWorkerUrl)

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'
const MOBILE = '(max-width: 899px)'
const SHEET_PEEK = 208 // keep in sync with --sheet-peek in theme.css

const RING_KM = 1
const RING_MS = 900
const PLACE_FADE_MS = 120 // keep in sync with .is-out in MapView.css
const RING_SOURCE = 'walk-ring'

const PLACE_LABELS: Record<Place['type'], string> = {
  restaurant: 'Food',
  cafe: 'Cafe',
  parking: 'Parking',
}

const easeOut = (t: number) => 1 - (1 - t) ** 3

/** A circle on the ground as a polygon, so it tilts with the map. */
function circle(center: Coords, km: number): Parameters<maplibregl.GeoJSONSource['setData']>[0] {
  const dLat = km / 111.195
  const dLng = dLat / Math.cos((center.lat * Math.PI) / 180)
  const ring = Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI
    return [center.lng + dLng * Math.cos(a), center.lat + dLat * Math.sin(a)]
  })
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }
}

function showAll(map: maplibregl.Map, theaters: Theater[], user: Coords | null, duration: number) {
  const bounds = new maplibregl.LngLatBounds()
  theaters.forEach((t) => bounds.extend([t.lng, t.lat]))
  if (user) bounds.extend([user.lng, user.lat])
  map.fitBounds(bounds, { padding: 48, maxZoom: 13, pitch: 0, duration })
}

export default function MapView({
  theaters,
  places,
  selectedTheaterId,
  hoveredTheaterId,
  onSelectTheater,
  userCoords,
  intro = 'done',
  onReady,
}: {
  theaters: Theater[]
  places: Place[]
  selectedTheaterId: string | null
  hoveredTheaterId: string | null
  onSelectTheater: (id: string) => void
  /** null when we don't know where the user really is */
  userCoords: Coords | null
  /** Opening sequence state, see useIntro */
  intro?: IntroState
  /** Called once the base map has been drawn */
  onReady?: () => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const theaterMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map())
  const placeMarkersRef = useRef(
    new Map<string, { km: number; marker: maplibregl.Marker }>(),
  )
  // The walking ring around the selected theater, and how far it has spread
  const ringRef = useRef<{ center: Coords; km: number } | null>(null)

  // Draw the ring at its current size and reveal the places it has reached
  const drawRing = () => {
    const ring = ringRef.current
    mapRef.current
      ?.getSource<maplibregl.GeoJSONSource>(RING_SOURCE)
      ?.setData(ring ? circle(ring.center, ring.km) : { type: 'FeatureCollection', features: [] })
    placeMarkersRef.current.forEach(({ km, marker }) => {
      marker.getElement().classList.toggle('is-in', !!ring && ring.km >= Math.min(km, RING_KM))
    })
  }

  // Init map once
  useEffect(() => {
    const container = containerRef.current
    if (!container || mapRef.current) return

    const map = new maplibregl.Map({
      container,
      style: MAP_STYLE,
      center: [BENGALURU_CENTER.lng, BENGALURU_CENTER.lat],
      zoom: 11,
      attributionControl: { compact: true },
    })
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right')

    // Keep the camera's centre inside the part of the map that isn't covered
    const mq = window.matchMedia(MOBILE)
    const applyPadding = () =>
      map.setPadding({ top: 56, right: 0, left: 0, bottom: mq.matches ? SHEET_PEEK : 0 })
    applyPadding()
    mq.addEventListener('change', applyPadding)

    // City-level zoom collapses theater labels to small circles
    const applyZoomClass = () => container.classList.toggle('is-far', map.getZoom() < 11.5)
    applyZoomClass()
    map.on('zoom', applyZoomClass)

    map.on('style.load', () => {
      const firstLabel = map.getStyle().layers.find((l) => l.type === 'symbol')?.id
      map.addSource(RING_SOURCE, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer(
        {
          id: 'walk-ring-fill',
          type: 'fill',
          source: RING_SOURCE,
          paint: { 'fill-color': '#f84464', 'fill-opacity': 0.05 },
        },
        firstLabel,
      )
      map.addLayer(
        {
          id: 'walk-ring-line',
          type: 'line',
          source: RING_SOURCE,
          paint: { 'line-color': '#f84464', 'line-opacity': 0.35, 'line-width': 1.5 },
        },
        firstLabel,
      )
      drawRing()
    })
    map.once('load', () => onReady?.())

    mapRef.current = map
    return () => {
      mq.removeEventListener('change', applyPadding)
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Changes only if the set of theaters changes, not when distances are recalculated
  const theaterKey = theaters
    .map((t) => t.id)
    .sort()
    .join()

  // Theater markers. DOM markers don't need the style to be loaded, so don't wait for it.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const markers = theaterMarkersRef.current

    theaters.forEach((theater, i) => {
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'theater-marker'
      el.setAttribute('aria-label', theater.name)

      el.style.setProperty('--i', String(i)) // nearest first, for the opening sequence

      // MapLibre owns `transform` on `el`; all our styling goes on this child.
      const pill = document.createElement('span')
      pill.className = 'theater-marker-pill'
      // The small circle shows the first four letters. The rest unfolds with the price.
      const name = theater.name.split(':')[0]
      const chain = document.createElement('b')
      const rest = document.createElement('span')
      rest.className = 'theater-marker-rest'
      rest.textContent = name.slice(4)
      chain.append(name.slice(0, 4), rest)
      const price = document.createElement('span')
      price.className = 'theater-marker-price'
      price.textContent = theater.priceRange.split('-')[0].trim()
      pill.append(chain, price)
      el.append(pill)

      el.addEventListener('click', (e) => {
        e.stopPropagation()
        onSelectTheater(theater.id)
      })
      markers.set(
        theater.id,
        new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([theater.lng, theater.lat])
          .addTo(map),
      )
    })
    return () => {
      markers.forEach((m) => m.remove())
      markers.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theaterKey])

  // The list re-sorts when the user's location arrives. Keep the pins in the same
  // order as the cards, so each pair arrives together in the opening sequence.
  useEffect(() => {
    theaters.forEach((theater, i) => {
      theaterMarkersRef.current.get(theater.id)?.getElement().style.setProperty('--i', String(i))
    })
  }, [theaters])

  // Selected / hovered state. Must stay below the effect that creates the markers.
  useEffect(() => {
    theaterMarkersRef.current.forEach((marker, id) => {
      const el = marker.getElement()
      el.classList.toggle('is-selected', id === selectedTheaterId)
      el.classList.toggle('is-hovered', id === hoveredTheaterId)
    })
  }, [selectedTheaterId, hoveredTheaterId, theaterKey])

  // Camera: tilt into the selected theater, then spread the walking ring.
  // With nothing selected, look straight down at the whole city.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const theater = theaters.find((t) => t.id === selectedTheaterId)
    map.stop()
    if (!theater) {
      showAll(map, theaters, userCoords, 800)
      return
    }

    let frame = 0
    const spread = () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const start = performance.now()
      const step = (now: number) => {
        const t = reduced ? 1 : Math.min(1, Math.max(0, (now - start) / RING_MS))
        ringRef.current = { center: theater, km: RING_KM * easeOut(t) }
        drawRing()
        if (t < 1) frame = requestAnimationFrame(step)
      }
      step(start)
    }

    const [west, south, east, north] = [-1, -1, 1, 1].map((sign, i) => {
      const dLat = RING_KM / 111.195
      return i % 2
        ? theater.lat + sign * dLat
        : theater.lng + (sign * dLat) / Math.cos((theater.lat * Math.PI) / 180)
    })
    // Listen before moving: with reduced motion the camera jumps immediately
    map.once('moveend', spread)
    map.fitBounds([west, south, east, north], {
      padding: 16,
      pitch: window.matchMedia(MOBILE).matches ? 30 : 45,
      duration: 1100,
    })

    return () => {
      map.off('moveend', spread)
      cancelAnimationFrame(frame)
      ringRef.current = null
      drawRing()
    }
    // Don't move the camera again just because distances were recalculated while
    // a theater is selected.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTheaterId, selectedTheaterId ? null : userCoords])

  // Nearby place markers. Only touch what changed, so toggling one filter
  // doesn't make the other pins pop in again.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const markers = placeMarkersRef.current
    const theater = theaters.find((t) => t.id === selectedTheaterId)

    const wanted = new Set(places.map((p) => p.id))
    markers.forEach(({ marker }, id) => {
      if (wanted.has(id)) return
      markers.delete(id)
      marker.getPopup()?.remove()
      marker.getElement().classList.add('is-out')
      setTimeout(() => marker.remove(), PLACE_FADE_MS)
    })

    places.forEach((place) => {
      if (markers.has(place.id)) return
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'place-marker'
      el.setAttribute('aria-label', `${place.name} (${PLACE_LABELS[place.type]})`)
      el.innerHTML = `<span class="place-marker-dot place-${place.type}">${MAKI[place.type]}</span>`

      const walk = theater ? ` · ${walkMinutes(theater, place)} min walk` : ''
      const popup = new maplibregl.Popup({ offset: 20, closeButton: false, className: 'place-popup' })
        .setHTML(
          `<strong>${place.name}</strong><span>${PLACE_LABELS[place.type]}${walk} · ★ ${place.rating.toFixed(1)}</span>`,
        )
      markers.set(place.id, {
        km: theater ? haversineKm(theater, place) : 0,
        marker: new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([place.lng, place.lat])
          .setPopup(popup)
          .addTo(map),
      })
    })
    // If the ring is already open (a filter was toggled), show them straight away.
    // The frame in between lets the pop-in transition run.
    const frame = requestAnimationFrame(drawRing)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places])

  useEffect(() => {
    const markers = placeMarkersRef.current
    return () => {
      markers.forEach(({ marker }) => marker.remove())
      markers.clear()
    }
  }, [])

  // User location: only drawn when it is real
  useEffect(() => {
    const map = mapRef.current
    if (!map || !userCoords) return
    const el = document.createElement('div')
    el.className = 'user-dot'
    const marker = new maplibregl.Marker({ element: el })
      .setLngLat([userCoords.lng, userCoords.lat])
      .addTo(map)
    return () => {
      marker.remove()
    }
  }, [userCoords])

  return <div ref={containerRef} className="map-view" data-intro={intro} />
}
