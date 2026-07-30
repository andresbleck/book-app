// Interfaz de Favourites.

import { Link } from 'react-router-dom'
import BookCard from '../../components/BookCard/BookCard'
import { useFavouritesViewModel } from './useFavouritesViewModel'
import './FavouriteView.css'

function FavouriteView() {
  const { favourites, loading, error, removeBook } = useFavouritesViewModel()

  const isEmpty = !loading && !error && favourites.length === 0

  return (
    <main className="favourites">
      <h1 className="favourites__title">Favourites</h1>

      {loading && <p className="favourites__status">Loading…</p>}

      {error && (
        <p className="favourites__error" role="alert">
          {error}
        </p>
      )}

      {isEmpty && (
        <div className="favourites__empty">
          <p className="favourites__empty-text">
            No favourites yet. Search for a book and tap Favourite to keep it
            here.
          </p>
          <Link className="favourites__empty-action" to="/">
            Add your first book
          </Link>
        </div>
      )}

      <ul className="favourites__grid">
        {favourites.map((book) => (
          <li className="favourites__item" key={book.id}>
            <BookCard
              book={book}
              isFavourite
              onToggleFavourite={() => void removeBook(book.id)}
            />
          </li>
        ))}
      </ul>
    </main>
  )
}

export default FavouriteView
