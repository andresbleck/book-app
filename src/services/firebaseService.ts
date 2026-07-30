// Inicialización de Firebase y acceso a Realtime Database.

import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app'
import { get, getDatabase, ref, remove, set } from 'firebase/database'
import type { Book } from '../types/book'

const firebaseConfig: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Fallar aquí, con los nombres exactos, evita errores opacos al primer uso.
const missingKeys = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key)

if (missingKeys.length > 0) {
  throw new Error(
    `Configuración de Firebase incompleta. Faltan variables de entorno para: ${missingKeys.join(', ')}.`,
  )
}

// getApps() evita reinicializar la app en los recargados en caliente de Vite.
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)

/** Instancia de Realtime Database compartida por toda la aplicación. */
export const db = getDatabase(app)

const FAVOURITES_PATH = 'favourites'

/**
 * Convierte el id de Open Library en una clave válida de Realtime Database.
 *
 * Las work keys llegan como "/works/OL27482W" y las claves no admiten
 * ".", "#", "$", "[", "]" ni "/", que separa niveles del árbol.
 */
function toKey(bookId: string): string {
  return bookId.replaceAll(/[.#$[\]/]/g, '_')
}

/** Descarta registros que no tengan la forma esperada de un libro. */
function toBook(data: unknown): Book | null {
  if (typeof data !== 'object' || data === null) {
    return null
  }

  const candidate = data as Partial<Book>

  if (typeof candidate.id !== 'string' || typeof candidate.title !== 'string') {
    return null
  }

  return {
    id: candidate.id,
    title: candidate.title,
    author: candidate.author ?? null,
    publishYear: candidate.publishYear ?? null,
    category: candidate.category ?? null,
    coverUrl: candidate.coverUrl ?? null,
  }
}

/**
 * Guarda un libro en favoritos.
 *
 * Usa el id del libro como clave, de modo que marcar dos veces el mismo libro
 * lo sobrescribe en lugar de duplicarlo.
 *
 * @throws Error si la escritura falla.
 */
export async function addFavouriteBook(book: Book): Promise<void> {
  try {
    await set(ref(db, `${FAVOURITES_PATH}/${toKey(book.id)}`), book)
  } catch (cause) {
    throw new Error(`No se pudo guardar "${book.title}" en favoritos.`, {
      cause,
    })
  }
}

/**
 * Elimina un libro de favoritos. Borrar una clave inexistente no es un error.
 *
 * @throws Error si el borrado falla.
 */
export async function removeFavouriteBook(bookId: string): Promise<void> {
  try {
    await remove(ref(db, `${FAVOURITES_PATH}/${toKey(bookId)}`))
  } catch (cause) {
    throw new Error('No se pudo eliminar el libro de favoritos.', { cause })
  }
}

/**
 * Devuelve todos los libros guardados en favoritos.
 *
 * @throws Error si la lectura falla.
 */
export async function getFavourites(): Promise<Book[]> {
  let value: unknown

  try {
    const snapshot = await get(ref(db, FAVOURITES_PATH))

    if (!snapshot.exists()) {
      return []
    }

    value = snapshot.val()
  } catch (cause) {
    throw new Error('No se pudieron cargar los favoritos.', { cause })
  }

  if (typeof value !== 'object' || value === null) {
    throw new Error(
      'El nodo de favoritos tiene un formato inesperado: se esperaba un objeto.',
    )
  }

  return Object.values(value)
    .map(toBook)
    .filter((book): book is Book => book !== null)
}
