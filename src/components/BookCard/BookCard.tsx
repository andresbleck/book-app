import type { Book } from '../../types/book'
import './BookCard.css'

interface BookCardProps {
  book: Book
  /** Marca la card como ya guardada: el botón pasa a ofrecer quitarla. */
  isFavourite?: boolean
  onToggleFavourite?: (book: Book) => void
}

function BookCard({ book, isFavourite = false, onToggleFavourite }: BookCardProps) {
  return (
    <article className="book-card">
      <div className="book-card__cover">
        {book.coverUrl ? (
          <img
            className="book-card__image"
            src={book.coverUrl}
            alt={`Cover of ${book.title}`}
            loading="lazy"
          />
        ) : (
          <span className="book-card__no-cover">No cover</span>
        )}
      </div>

      <div className="book-card__body">
        <h2 className="book-card__title">{book.title}</h2>
        <p className="book-card__author">{book.author ?? 'Unknown author'}</p>

        <div className="book-card__meta">
          <span className="book-card__year">
            {book.publishYear ?? 'Unknown year'}
          </span>
          {book.category && (
            <span className="book-card__category">{book.category}</span>
          )}
        </div>
      </div>

      <button
        type="button"
        className={
          isFavourite
            ? 'book-card__favourite book-card__favourite--active'
            : 'book-card__favourite'
        }
        aria-label={
          isFavourite
            ? `Remove ${book.title} from favourites`
            : `Add ${book.title} to favourites`
        }
        onClick={() => onToggleFavourite?.(book)}
      >
        <span aria-hidden="true">{isFavourite ? '♥' : '♡'}</span>{' '}
        {isFavourite ? 'Remove' : 'Favourite'}
      </button>
    </article>
  )
}

export default BookCard
