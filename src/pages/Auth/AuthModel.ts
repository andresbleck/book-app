// Datos y lógica de negocio específicos de Auth.

import {
  loginUser,
  logoutUser,
  registerUser,
} from '../../services/firebaseService'
import type { User } from 'firebase/auth'

/** Mínimo que impone Firebase Auth; validarlo aquí ahorra el viaje de red. */
const MIN_PASSWORD_LENGTH = 6

/**
 * Normaliza el email y comprueba las credenciales antes de llamar al servicio.
 *
 * @returns el email ya recortado y en minúsculas.
 * @throws Error si algún campo está vacío o la contraseña es demasiado corta.
 */
function normaliseCredentials(email: string, password: string): string {
  const cleanEmail = email.trim().toLowerCase()

  if (!cleanEmail) {
    throw new Error('Introduce tu correo electrónico.')
  }

  if (!password) {
    throw new Error('Introduce tu contraseña.')
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    )
  }

  return cleanEmail
}

/**
 * Crea una cuenta y devuelve el usuario de Firebase resultante.
 *
 * @throws Error si las credenciales no son válidas o el registro falla.
 */
export async function register(email: string, password: string): Promise<User> {
  const cleanEmail = normaliseCredentials(email, password)
  const credential = await registerUser(cleanEmail, password)

  return credential.user
}

/**
 * Inicia sesión y devuelve el usuario de Firebase resultante.
 *
 * @throws Error si las credenciales no son válidas o el acceso falla.
 */
export async function login(email: string, password: string): Promise<User> {
  const cleanEmail = normaliseCredentials(email, password)
  const credential = await loginUser(cleanEmail, password)

  return credential.user
}

/**
 * Cierra la sesión actual.
 *
 * @throws Error si el cierre de sesión falla.
 */
export async function logout(): Promise<void> {
  await logoutUser()
}
