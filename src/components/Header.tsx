import type { Movie } from '../types'
import AboutDialog from './AboutDialog'
import './Header.css'

export default function Header({ movie }: { movie: Movie }) {
  return (
    <header className="app-header">
      <div className="brand">
        <span className="brand-book">book</span>
        <span className="brand-my">My</span>
        <span className="brand-show">Show</span>
      </div>
      <AboutDialog />
      <div className="movie-meta">
        <h1>{movie.title}</h1>
        <div className="movie-sub">
          <span className="rating">★ {movie.rating}/5</span>
          <span className="dot">•</span>
          <span>{movie.genre}</span>
          <span className="dot">•</span>
          <span>{movie.duration}</span>
          <span className="dot">•</span>
          <span className="cert">{movie.certificate}</span>
        </div>
      </div>
    </header>
  )
}
