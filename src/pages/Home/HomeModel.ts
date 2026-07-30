// Datos y lógica de negocio específicos de Home.

import {
  addFavouriteBook,
  getFavourites,
  removeFavouriteBook,
} from '../../services/firebaseService'
import { searchBooks } from '../../services/openLibraryService'
import type { Book } from '../../types/book'

/** Longitud mínima de la query para que merezca la pena buscar. */
const MIN_QUERY_LENGTH = 2

/** Palabras clave a partir de las que se compone la selección inicial. */
const SEED_KEYWORDS = [
  'La odisea',
  'El código Da Vinci',
  'La isla misteriosa',
  'Cien años de soledad',
  'Don Quijote de la Mancha',
  'El principito',
  'Rayuela',
  'La sombra del viento',
  'Crónica de una muerte anunciada',
  'El nombre de la rosa',
  'Veinte mil leguas de viaje submarino',
  'La casa de los espíritus',
] as const

/** Cuántas búsquedas semilla se lanzan en paralelo en cada arranque. */
const SEED_KEYWORDS_PER_LOAD = 4

/** Tamaño exacto de la selección inicial. */
const INITIAL_BOOKS_COUNT = 20

/** Copia barajada con Fisher-Yates; no muta el array recibido. */
function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items]

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = result[i]
    result[i] = result[j]
    result[j] = temp
  }

  return result
}

/** Descarta libros repetidos conservando la primera aparición de cada id. */
function dedupeById(books: Book[]): Book[] {
  const byId = new Map<string, Book>()

  for (const book of books) {
    if (!byId.has(book.id)) {
      byId.set(book.id, book)
    }
  }

  return [...byId.values()]
}

/**
 * Busca libros a partir de la query escrita en el buscador.
 *
 * Devuelve un array vacío si la query, ya recortada, no alcanza el mínimo de
 * caracteres. Los errores de red o de la API se propagan desde el servicio.
 */
export async function getBooks(query: string): Promise<Book[]> {
  const cleanQuery = query.trim()

  if (cleanQuery.length < MIN_QUERY_LENGTH) {
    return []
  }

  return searchBooks(cleanQuery)
}

/**
 * Selección inicial de Home: 20 libros únicos, distinta en cada arranque.
 *
 * Escoge al azar varias palabras clave de la lista semilla, lanza sus búsquedas
 * en paralelo, fusiona los resultados, elimina duplicados y baraja el conjunto.
 * Los errores de red o de la API se propagan desde el servicio.
 */
export async function initialBooks(): Promise<Book[]> {
  const keywords = shuffle(SEED_KEYWORDS).slice(0, SEED_KEYWORDS_PER_LOAD)

  const results = await Promise.all(
    keywords.map((keyword) => searchBooks(keyword)),
  )

  const unique = dedupeById(results.flat())

  console.log(
    `[HomeModel] semillas: ${keywords.join(', ')} → ${results.flat().length} libros, ${unique.length} únicos`,
  )

  return shuffle(unique).slice(0, INITIAL_BOOKS_COUNT)
}

/**
 * Ids de los libros ya guardados, para saber qué cards marcar como favoritas.
 *
 * Los errores se propagan desde el servicio.
 */
export async function loadFavouriteIds(): Promise<string[]> {
  const favourites = await getFavourites()

  return favourites.map((book) => book.id)
}

/** Guarda un libro en favoritos. Los errores se propagan desde el servicio. */
export async function saveFavourite(book: Book): Promise<void> {
  await addFavouriteBook(book)
}

/** Quita un libro de favoritos. Los errores se propagan desde el servicio. */
export async function deleteFavourite(bookId: string): Promise<void> {
  await removeFavouriteBook(bookId)
}
