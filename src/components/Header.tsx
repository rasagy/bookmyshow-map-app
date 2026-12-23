import type { Movie } from '../types'
import AboutDialog from './AboutDialog'
import './Header.css'

export default function Header({ movie }: { movie: Movie }) {
  const genres = movie.genre.split(' / ')

  return (
    <header className="app-header">
      <span className="brand">
        book<i className="brand-ticket">my</i>show
      </span>
      <AboutDialog />
      <div className="movie-meta">
        <h1>
          {movie.title}
          <span className="movie-language"> - ({movie.language})</span>
        </h1>
        <ul className="movie-pills">
          {[movie.duration, movie.certificate, ...genres].map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="movie-line">
          {movie.duration} · {movie.certificate} · {genres[0]}
        </p>
      </div>
    </header>
  )
}
