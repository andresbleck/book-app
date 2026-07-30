// Estado y acciones de React para Favourites.

import { useCallback, useEffect, useState } from 'react'
import { deleteFavourite, loadFavourites } from './FavouritesModel'
import { useAuth } from '../../context/AuthContext'
import type { Book } from '../../types/book'

function toMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback
}

export function useFavouritesViewModel() {
  const { user } = useAuth()

  const [favourites, setFavourites] = useState<Book[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Expuesta además como acción para que la View pueda reintentar tras un error.
  const loadBooks = useCallback(async () => {
    // La ruta está protegida, pero el ViewModel no da por hecho que haya sesión.
    if (!user) {
      setFavourites([])
      return
    }

    setLoading(true)
    setError(null)

    try {
      setFavourites(await loadFavourites(user.uid))
    } catch (cause) {
      setFavourites([])
      setError(toMessage(cause, 'No se pudieron cargar los favoritos.'))
    } finally {
      setLoading(false)
    }
  }, [user])

  const removeBook = useCallback(
    async (bookId: string) => {
      if (!user) {
        return
      }

      setError(null)

      try {
        await deleteFavourite(user.uid, bookId)
        // Se actualiza en local en lugar de recargar: la escritura ya confirmó.
        setFavourites((current) => current.filter((book) => book.id !== bookId))
      } catch (cause) {
        setError(toMessage(cause, 'No se pudo eliminar el libro de favoritos.'))
      }
    },
    [user],
  )

  useEffect(() => {
    void loadBooks()
  }, [loadBooks])

  return { favourites, loading, error, loadBooks, removeBook }
}

export type FavouritesViewModel = ReturnType<typeof useFavouritesViewModel>
