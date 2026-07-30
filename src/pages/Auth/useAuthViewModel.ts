// Estado y acciones de React para Auth.

import { useCallback, useState } from 'react'
import { login, register } from './AuthModel'

/** Qué formulario se está mostrando: acceso o alta de cuenta. */
export type AuthMode = 'login' | 'register'

export function useAuthViewModel() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<AuthMode>('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register(email, password)
      }

      // Nunca se conserva la contraseña una vez usada.
      setPassword('')
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo completar la operación.',
      )
    } finally {
      setLoading(false)
    }
  }, [email, mode, password])

  const toggleMode = useCallback(() => {
    setMode((current) => (current === 'login' ? 'register' : 'login'))
    // El error del formulario anterior no aplica al nuevo.
    setError(null)
  }, [])

  return {
    email,
    setEmail,
    password,
    setPassword,
    mode,
    loading,
    error,
    handleSubmit,
    toggleMode,
  }
}

export type AuthViewModel = ReturnType<typeof useAuthViewModel>
