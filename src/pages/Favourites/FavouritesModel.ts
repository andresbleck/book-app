// Datos y lógica de negocio específicos de Favourites.
//
// Envuelve el servicio de Firebase para que el ViewModel y la View no
// dependan de él: si mañana cambia la base de datos, solo cambia el servicio.

import {
  addFavouriteBook,
  getFavourites,
  removeFavouriteBook,
} from '../../services/firebaseService'
import type { Book } from '../../types/book'

/**
 * Devuelve los libros guardados en favoritos.
 *
 * Los errores se propagan desde el servicio.
 */
export async function loadFavourites(): Promise<Book[]> {
  return getFavourites()
}

/**
 * Guarda un libro en favoritos.
 *
 * Los errores se propagan desde el servicio.
 */
export async function saveFavourite(book: Book): Promise<void> {
  await addFavouriteBook(book)
}

/**
 * Elimina de favoritos el libro con el id indicado.
 *
 * Los errores se propagan desde el servicio.
 */
export async function deleteFavourite(bookId: string): Promise<void> {
  await removeFavouriteBook(bookId)
}
