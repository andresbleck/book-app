// Acceso a la API de Open Library.

import type { Book } from '../types/book'

// Las portadas se sirven desde un host propio, distinto al de la Search API.
const COVERS_BASE_URL = 'https://covers.openlibrary.org/b/id'

// La Search API solo devuelve "subject" si se piden los campos explícitamente.
const SEARCH_FIELDS = 'key,title,author_name,first_publish_year,cover_i,subject'

/** Documento tal y como lo devuelve la Search API (solo los campos que usamos). */
interface OpenLibraryDoc {
  key?: string
  title?: string
  author_name?: string[]
  first_publish_year?: number
  cover_i?: number
  subject?: string[]
}

interface OpenLibrarySearchResponse {
  docs?: OpenLibraryDoc[]
}

function buildCoverUrl(coverId: number | undefined): string | null {
  return typeof coverId === 'number' ? `${COVERS_BASE_URL}/${coverId}-M.jpg` : null
}

function toBook(doc: OpenLibraryDoc): Book | null {
  if (!doc.key || !doc.title) {
    return null
  }

  return {
    id: doc.key,
    title: doc.title,
    author: doc.author_name?.[0] ?? null,
    publishYear: doc.first_publish_year ?? null,
    category: doc.subject?.[0] ?? null,
    coverUrl: buildCoverUrl(doc.cover_i),
  }
}

/**
 * Busca libros en Open Library a partir de un término de búsqueda.
 *
 * @throws Error si falta la configuración, si la petición HTTP falla
 *         o si la API devuelve una respuesta con un formato inesperado.
 */
export async function searchBooks(searchTerm: string): Promise<Book[]> {
  const baseUrl = import.meta.env.VITE_OPEN_LIBRARY_API_URL

  if (!baseUrl) {
    throw new Error(
      'Falta la variable de entorno VITE_OPEN_LIBRARY_API_URL.',
    )
  }

  const url =
    `${baseUrl.replace(/\/+$/, '')}/search.json` +
    `?q=${encodeURIComponent(searchTerm)}&fields=${SEARCH_FIELDS}`

  console.log('[openLibraryService] GET', url)

  let response: Response
  try {
    response = await fetch(url)
  } catch (cause) {
    throw new Error(
      `No se pudo conectar con Open Library al buscar "${searchTerm}".`,
      { cause },
    )
  }

  if (!response.ok) {
    throw new Error(
      `La búsqueda en Open Library falló con estado ${response.status} ${response.statusText}.`,
    )
  }

  let data: OpenLibrarySearchResponse
  try {
    data = await response.json()
  } catch (cause) {
    throw new Error(
      'Open Library devolvió una respuesta que no es JSON válido.',
      { cause },
    )
  }

  if (!data || !Array.isArray(data.docs)) {
    throw new Error(
      'Open Library devolvió una respuesta inesperada: falta el array "docs".',
    )
  }

  const books = data.docs
    .map(toBook)
    .filter((book): book is Book => book !== null)

  console.log(
    `[openLibraryService] "${searchTerm}": ${data.docs.length} docs recibidos, ${books.length} libros mapeados`,
  )
  console.table(books)

  return books
}
