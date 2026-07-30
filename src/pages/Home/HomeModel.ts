// Datos y lógica de negocio específicos de Home.

import {
  addFavourite,
  getFavourites,
  removeFavourite,
} from '../../services/firebaseService'
import { searchBooks } from '../../services/openLibraryService'
import type { Book } from '../../types/book'

/** Longitud mínima de la query para que merezca la pena buscar. */
const MIN_QUERY_LENGTH = 2

/**
 * Géneros con los que se compone la selección inicial.
 *
 * Se consultan como `subject:"…"`, que devuelve libros variados de la materia
 * en lugar de todas las ediciones de un mismo título.
 */
const SEED_GENRES = [
  'fantasy',
  'science fiction',
  'mystery',
  'thriller',
  'romance',
  'historical fiction',
  'poetry',
  'biography',
  'philosophy',
  'horror',
  'adventure',
  'travel',
  'cooking',
  'art',
  'psychology',
  'graphic novels',
] as const

/** Cuántos géneros se consultan en paralelo en cada arranque. */
const GENRES_PER_LOAD = 6

/** Cuántos libros se toman como máximo de cada género. */
const BOOKS_PER_GENRE = 4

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

/**
 * Clave para detectar el mismo libro publicado en ediciones distintas.
 *
 * Cada edición es un "work" diferente en Open Library, con su propio id, así
 * que el id no basta: hay que comparar por título normalizado (sin acentos,
 * mayúsculas ni puntuación).
 */
function titleKey(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/g, '')
    .replaceAll(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** "science fiction" → "Science Fiction" */
function toGenreLabel(genre: string): string {
  return genre.replaceAll(/\b\w/g, (letter) => letter.toUpperCase())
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

  const books = await searchBooks(cleanQuery)
  const withCover = books.filter((book) => book.coverUrl)

  // Si ningún resultado tiene portada, es preferible enseñarlos sin ella
  // antes que dejar la búsqueda en blanco.
  return withCover.length > 0 ? withCover : books
}

/**
 * Selección inicial de Home: 20 libros únicos, distinta en cada arranque.
 *
 * Escoge varios géneros al azar, los consulta en paralelo y toma unos pocos
 * libros de cada uno, descartando los que no tienen portada y los títulos ya
 * vistos. El reparto por géneros garantiza variedad temática.
 * Los errores de red o de la API se propagan desde el servicio.
 */
export async function initialBooks(): Promise<Book[]> {
  const genres = shuffle(SEED_GENRES).slice(0, GENRES_PER_LOAD)

  const results = await Promise.all(
    genres.map((genre) => searchBooks(`subject:"${genre}"`)),
  )

  const seenIds = new Set<string>()
  const seenTitles = new Set<string>()

  const picksByGenre = results.map((books, index) => {
    const genre = genres[index]
    const picks: Book[] = []

    // Se barajan los resultados de cada género para que dos arranques con el
    // mismo género no muestren los mismos libros.
    for (const book of shuffle(books)) {
      if (picks.length >= BOOKS_PER_GENRE) {
        break
      }

      const key = titleKey(book.title)

      if (!book.coverUrl || seenIds.has(book.id) || seenTitles.has(key)) {
        continue
      }

      seenIds.add(book.id)
      seenTitles.add(key)
      // El género consultado describe mejor el libro que subject[0], que suele
      // ser una etiqueta genérica del tipo "Fiction".
      picks.push({ ...book, category: toGenreLabel(genre) })
    }

    return picks
  })

  // Reparto por rondas: primero un libro de cada género, luego el segundo, etc.
  // Así el recorte final a 20 no deja ningún género fuera.
  const merged: Book[] = []

  for (let round = 0; round < BOOKS_PER_GENRE; round++) {
    for (const picks of picksByGenre) {
      if (picks[round]) {
        merged.push(picks[round])
      }
    }
  }

  console.log(
    `[HomeModel] géneros: ${genres.join(', ')} → ${merged.length} libros con portada y título único`,
  )

  return shuffle(merged.slice(0, INITIAL_BOOKS_COUNT))
}

/**
 * Ids de los libros ya guardados por el usuario, para saber qué cards marcar
 * como favoritas.
 *
 * Los errores se propagan desde el servicio.
 */
export async function loadFavouriteIds(userId: string): Promise<string[]> {
  const favourites = await getFavourites(userId)

  return favourites.map((book) => book.id)
}

/** Guarda un libro en favoritos. Los errores se propagan desde el servicio. */
export async function saveFavourite(userId: string, book: Book): Promise<void> {
  await addFavourite(userId, book)
}

/** Quita un libro de favoritos. Los errores se propagan desde el servicio. */
export async function deleteFavourite(
  userId: string,
  bookId: string,
): Promise<void> {
  await removeFavourite(userId, bookId)
}
