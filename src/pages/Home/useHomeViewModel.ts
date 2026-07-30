// Estado y acciones de React para Home.

import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  deleteFavourite,
  getBooks,
  initialBooks,
  loadFavouriteIds,
  saveFavourite,
} from './HomeModel'
import { useAuth } from '../../context/AuthContext'
import type { Book } from '../../types/book'

export function useHomeViewModel() {
  // La query vive en la URL (?q=...), donde la escribe el buscador del Header.
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q')?.trim() ?? ''

  // location.key cambia en cada navegación, incluso al pulsar un enlace hacia
  // la ruta en la que ya estás: es lo que permite que "Home" recargue.
  const { key: navigationKey } = useLocation()

  const { user } = useAuth()
  const navigate = useNavigate()

  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [favouriteIds, setFavouriteIds] = useState<ReadonlySet<string>>(
    new Set(),
  )

  useEffect(() => {
    // Evita que una carga obsoleta pise el estado si la query cambia antes
    // de que termine (o si StrictMode monta el efecto dos veces).
    let cancelled = false

    setLoading(true)
    setError(null)

    const load = query ? getBooks(query) : initialBooks()

    load
      .then((result) => {
        if (!cancelled) {
          setBooks(result)
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) {
          return
        }

        setBooks([])
        setError(
          cause instanceof Error
            ? cause.message
            : 'No se pudo completar la búsqueda.',
        )
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [query, navigationKey])

  useEffect(() => {
    // Sin sesión no hay favoritos que marcar.
    if (!user) {
      setFavouriteIds(new Set())
      return
    }

    let cancelled = false

    loadFavouriteIds(user.uid)
      .then((ids) => {
        if (!cancelled) {
          setFavouriteIds(new Set(ids))
        }
      })
      .catch((cause: unknown) => {
        // Que fallen los favoritos no debe impedir ver el catálogo, así que
        // no se ocupa el estado de error, reservado a la búsqueda.
        console.warn('[useHomeViewModel] no se pudieron leer los favoritos:', cause)
      })

    return () => {
      cancelled = true
    }
  }, [user])

  const toggleFavourite = useCallback(async (book: Book) => {
    // Guardar favoritos exige sesión: sin ella, al formulario de acceso.
    if (!user) {
      navigate('/auth')
      return
    }

    const wasFavourite = favouriteIds.has(book.id)

    try {
      if (wasFavourite) {
        await deleteFavourite(user.uid, book.id)
      } else {
        await saveFavourite(user.uid, book)
      }

      setFavouriteIds((current) => {
        const next = new Set(current)

        if (wasFavourite) {
          next.delete(book.id)
        } else {
          next.add(book.id)
        }

        return next
      })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo actualizar los favoritos.',
      )
    }
  }, [favouriteIds, navigate, user])

  return { query, books, loading, error, favouriteIds, toggleFavourite }
}

export type HomeViewModel = ReturnType<typeof useHomeViewModel>
