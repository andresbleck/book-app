// Interfaz de Home.

import BookCard from '../../components/BookCard/BookCard'
import { useHomeViewModel } from './useHomeViewModel'
import './HomeView.css'

function HomeView() {
  const { query, books, loading, error, favouriteIds, toggleFavourite } =
    useHomeViewModel()

  return (
    <main className="home">
      <h1 className="home__title">
        {query ? `Results for “${query}”` : 'Discover books'}
      </h1>

      {loading && <p className="home__status">Loading…</p>}

      {error && (
        <p className="home__error" role="alert">
          {error}
        </p>
      )}

      <ul className="home__grid">
        {books.map((book) => (
          <li className="home__item" key={book.id}>
            <BookCard
              book={book}
              isFavourite={favouriteIds.has(book.id)}
              onToggleFavourite={() => void toggleFavourite(book)}
            />
          </li>
        ))}
      </ul>
    </main>
  )
}

export default HomeView
