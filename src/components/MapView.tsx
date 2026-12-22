import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// Vite doesn't statically discover the worker file maplibre-gl loads at runtime,
// so it gets dropped from the production build unless we import + register it explicitly.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { useEffect, useRef } from 'react'

maplibregl.setWorkerUrl(maplibreWorkerUrl)
import type { Coords } from '../utils/geolocation'
import { BENGALURU_CENTER } from '../utils/geolocation'
import type { Place, Theater } from '../types'
import './MapView.css'

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'

const PLACE_COLORS: Record<Place['type'], string> = {
  restaurant: '#f59e0b',
  cafe: '#8b5cf6',
  parking: '#0ea5e9',
}

const PLACE_ICONS: Record<Place['type'], string> = {
  restaurant: '🍽',
  cafe: '☕',
  parking: 'P',
}

export default function MapView({
  theaters,
  places,
  selectedTheaterId,
  onSelectTheater,
  userCoords,
}: {
  theaters: Theater[]
  places: Place[]
  selectedTheaterId: string | null
  onSelectTheater: (id: string) => void
  userCoords: Coords
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const theaterMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map())
  const placeMarkersRef = useRef<maplibregl.Marker[]>([])
  const userMarkerRef = useRef<maplibregl.Marker | null>(null)

  // Init map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: [BENGALURU_CENTER.lng, BENGALURU_CENTER.lat],
      zoom: 11,
      attributionControl: { compact: true },
    })
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right')
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Theater markers (static set, built once map exists)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const addMarkers = () => {
      theaterMarkersRef.current.forEach((m) => m.remove())
      theaterMarkersRef.current.clear()

      theaters.forEach((theater) => {
        const el = document.createElement('button')
        el.className = 'map-pin map-pin-theater'
        el.type = 'button'
        el.setAttribute('aria-label', theater.name)
        el.setAttribute('data-glyph', '🎬')
        el.addEventListener('click', (e) => {
          e.stopPropagation()
          onSelectTheater(theater.id)
        })

        const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([theater.lng, theater.lat])
          .addTo(map)

        theaterMarkersRef.current.set(theater.id, marker)
      })
    }

    if (map.isStyleLoaded()) addMarkers()
    else map.once('load', addMarkers)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theaters])

  // Highlight selected theater marker + fly to it
  useEffect(() => {
    theaterMarkersRef.current.forEach((marker, id) => {
      marker.getElement().classList.toggle('map-pin-active', id === selectedTheaterId)
    })

    const map = mapRef.current
    const theater = theaters.find((t) => t.id === selectedTheaterId)
    if (map && theater) {
      map.flyTo({ center: [theater.lng, theater.lat], zoom: 15, duration: 700 })
    }
  }, [selectedTheaterId, theaters])

  // Nearby place markers (rebuilt when filter/selection changes)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const addPlaceMarkers = () => {
      placeMarkersRef.current.forEach((m) => m.remove())
      placeMarkersRef.current = []

      places.forEach((place) => {
        const el = document.createElement('button')
        el.className = 'map-pin map-pin-place'
        el.type = 'button'
        el.style.background = PLACE_COLORS[place.type]
        el.setAttribute('data-glyph', PLACE_ICONS[place.type])
        el.setAttribute('aria-label', `${place.name} (${place.type})`)

        const popup = new maplibregl.Popup({ offset: 16, closeButton: false }).setHTML(
          `<div class="place-popup"><strong>${place.name}</strong><br/><span class="place-popup-meta">${place.type} · ★ ${place.rating}</span></div>`,
        )

        const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([place.lng, place.lat])
          .setPopup(popup)
          .addTo(map)

        placeMarkersRef.current.push(marker)
      })
    }

    if (map.isStyleLoaded()) addPlaceMarkers()
    else map.once('load', addPlaceMarkers)
  }, [places])

  // User location marker
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const place = () => {
      if (!userMarkerRef.current) {
        const el = document.createElement('div')
        el.className = 'user-dot'
        userMarkerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' })
      }
      userMarkerRef.current.setLngLat([userCoords.lng, userCoords.lat]).addTo(map)
    }

    if (map.isStyleLoaded()) place()
    else map.once('load', place)
  }, [userCoords])

  return <div ref={containerRef} className="map-view" />
}
