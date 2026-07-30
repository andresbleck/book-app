// Datos y lógica de negocio específicos de Favourites.
//
// Envuelve el servicio de Firebase para que el ViewModel y la View no
// dependan de él: si mañana cambia la base de datos, solo cambia el servicio.

import {
  addFavourite,
  getFavourites,
  removeFavourite,
} from '../../services/firebaseService'
import type { Book } from '../../types/book'

/**
 * Devuelve los libros guardados en favoritos por el usuario indicado.
 *
 * Los errores se propagan desde el servicio.
 */
export async function loadFavourites(userId: string): Promise<Book[]> {
  return getFavourites(userId)
}

/**
 * Guarda un libro en los favoritos del usuario indicado.
 *
 * Los errores se propagan desde el servicio.
 */
export async function saveFavourite(userId: string, book: Book): Promise<void> {
  await addFavourite(userId, book)
}

/**
 * Elimina de los favoritos del usuario el libro con el id indicado.
 *
 * Los errores se propagan desde el servicio.
 */
export async function deleteFavourite(
  userId: string,
  bookId: string,
): Promise<void> {
  await removeFavourite(userId, bookId)
}
