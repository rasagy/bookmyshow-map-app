import { useEffect, useState } from 'react'

export interface Coords {
  lat: number
  lng: number
}

// Fallback: central Bengaluru, used if the user denies/lacks geolocation
export const BENGALURU_CENTER: Coords = { lat: 12.9716, lng: 77.5946 }

export function haversineKm(a: Coords, b: Coords): number {
  const R = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const lat1 = (a.lat * Math.PI) / 180
  const lat2 = (b.lat * Math.PI) / 180

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2

  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export type LocationStatus = 'idle' | 'locating' | 'granted' | 'far' | 'denied' | 'unsupported'

export function useUserLocation() {
  const [coords, setCoords] = useState<Coords>(BENGALURU_CENTER)
  const [status, setStatus] = useState<LocationStatus>('idle')

  const requestLocation = () => {
    if (!('geolocation' in navigator)) {
      setStatus('unsupported')
      return
    }
    setStatus('locating')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        const isFar = haversineKm(here, BENGALURU_CENTER) > 60
        setCoords(isFar ? BENGALURU_CENTER : here)
        setStatus(isFar ? 'far' : 'granted')
      },
      () => {
        setCoords(BENGALURU_CENTER)
        setStatus('denied')
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  useEffect(() => {
    requestLocation()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { coords, status, requestLocation }
}

/** Straight-line distance x 1.3 for real streets, at 80 m per minute. */
export function walkMinutes(a: Coords, b: Coords): number {
  return Math.max(1, Math.round((haversineKm(a, b) * 1000 * 1.3) / 80))
}
