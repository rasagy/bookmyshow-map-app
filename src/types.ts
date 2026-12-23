export interface Movie {
  title: string
  genre: string
  language: string
  duration: string
  certificate: string
  rating: number
  votes: string
}

export interface Theater {
  id: string
  name: string
  area: string
  lat: number
  lng: number
  showtimes: string[]
  priceRange: string
  distanceKm?: number
}

export interface SelectedShow {
  theaterId: string
  time: string
}

export type PlaceType = 'restaurant' | 'cafe' | 'parking'

export interface Place {
  id: string
  theaterId: string
  name: string
  type: PlaceType
  lat: number
  lng: number
  rating: number
}
