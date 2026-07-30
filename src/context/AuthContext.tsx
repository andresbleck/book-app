// Sesión de Firebase compartida por toda la aplicación.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { User } from 'firebase/auth'
import {
  logoutUser,
  subscribeToAuthChanges,
} from '../services/firebaseService'

interface AuthContextValue {
  /** Usuario con sesión iniciada, o null si no hay ninguna. */
  user: User | null
  /** true mientras Firebase restaura la sesión previa desde el almacenamiento. */
  authLoading: boolean
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    // onAuthStateChanged avisa también del estado inicial, así que la primera
    // llamada es la que da por terminada la restauración de la sesión.
    const unsubscribe = subscribeToAuthChanges((currentUser) => {
      setUser(currentUser)
      setAuthLoading(false)
    })

    return unsubscribe
  }, [])

  const logout = useCallback(async () => {
    await logoutUser()
  }, [])

  const value = useMemo(
    () => ({ user, authLoading, logout }),
    [user, authLoading, logout],
  )

  // Hasta saber si hay sesión no se renderiza la app: así ninguna pantalla
  // llega a pintarse como "sin sesión" para corregirse un instante después.
  if (authLoading) {
    return (
      <p style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
        Loading…
      </p>
    )
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/**
 * Acceso a la sesión actual.
 *
 * @throws Error si se usa fuera de AuthProvider.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider.')
  }

  return context
}
