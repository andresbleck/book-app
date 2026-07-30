// Inicialización de Firebase: Authentication y Realtime Database.

import {
  FirebaseError,
  getApp,
  getApps,
  initializeApp,
  type FirebaseOptions,
} from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Unsubscribe,
  type User,
  type UserCredential,
} from 'firebase/auth'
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

/** Instancia de Authentication compartida por toda la aplicación. */
export const auth = getAuth(app)

/** Instancia de Realtime Database compartida por toda la aplicación. */
export const db = getDatabase(app)

/** Traducción de los códigos de error de Firebase Auth a mensajes de usuario. */
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'Ya existe una cuenta con ese correo.',
  'auth/invalid-email': 'El correo no tiene un formato válido.',
  'auth/missing-password': 'Introduce una contraseña.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/user-not-found': 'Correo o contraseña incorrectos.',
  'auth/wrong-password': 'Correo o contraseña incorrectos.',
  'auth/user-disabled': 'Esta cuenta está deshabilitada.',
  'auth/too-many-requests':
    'Demasiados intentos fallidos. Inténtalo de nuevo más tarde.',
  'auth/network-request-failed':
    'No se pudo conectar con el servidor de autenticación.',
  'auth/operation-not-allowed':
    'El acceso con correo y contraseña no está habilitado en Firebase.',
}

/**
 * Convierte un error de Firebase Auth en uno con mensaje legible.
 *
 * Los errores de Firebase llegan con textos del tipo
 * "Firebase: Error (auth/invalid-credential)", inservibles de cara al usuario.
 */
function toAuthError(cause: unknown, fallback: string): Error {
  if (cause instanceof FirebaseError) {
    return new Error(AUTH_ERROR_MESSAGES[cause.code] ?? fallback, { cause })
  }

  return new Error(fallback, { cause })
}

/**
 * Crea una cuenta con correo y contraseña, y deja la sesión iniciada.
 *
 * @throws Error con mensaje legible si el registro falla.
 */
export async function registerUser(
  email: string,
  password: string,
): Promise<UserCredential> {
  try {
    return await createUserWithEmailAndPassword(auth, email, password)
  } catch (cause) {
    throw toAuthError(cause, 'No se pudo crear la cuenta.')
  }
}

/**
 * Inicia sesión con correo y contraseña.
 *
 * @throws Error con mensaje legible si el acceso falla.
 */
export async function loginUser(
  email: string,
  password: string,
): Promise<UserCredential> {
  try {
    return await signInWithEmailAndPassword(auth, email, password)
  } catch (cause) {
    throw toAuthError(cause, 'No se pudo iniciar sesión.')
  }
}

/**
 * Cierra la sesión actual.
 *
 * @throws Error con mensaje legible si el cierre de sesión falla.
 */
export async function logoutUser(): Promise<void> {
  try {
    await signOut(auth)
  } catch (cause) {
    throw toAuthError(cause, 'No se pudo cerrar la sesión.')
  }
}

/**
 * Avisa de cada cambio de sesión, incluido el estado inicial al suscribirse.
 *
 * @param onChange recibe el User de Firebase, o null si no hay sesión.
 * @returns la función con la que cancelar la suscripción.
 */
export function subscribeToAuthChanges(
  onChange: (user: User | null) => void,
): Unsubscribe {
  return onAuthStateChanged(auth, onChange)
}

/**
 * Convierte el id de Open Library en una clave válida de Realtime Database.
 *
 * Las work keys llegan como "/works/OL27482W" y las claves no admiten
 * ".", "#", "$", "[", "]" ni "/", que separa niveles del árbol.
 */
function toKey(bookId: string): string {
  return bookId.replaceAll(/[.#$[\]/]/g, '_')
}

/** Nodo de favoritos de un usuario: users/{userId}/favourites */
function favouritesPath(userId: string): string {
  if (!userId) {
    throw new Error('Falta el identificador de usuario para sus favoritos.')
  }

  return `users/${userId}/favourites`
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
 * Guarda un libro en los favoritos del usuario indicado.
 *
 * Usa el id del libro como clave, de modo que marcar dos veces el mismo libro
 * lo sobrescribe en lugar de duplicarlo.
 *
 * @throws Error si la escritura falla.
 */
export async function addFavourite(userId: string, book: Book): Promise<void> {
  try {
    await set(ref(db, `${favouritesPath(userId)}/${toKey(book.id)}`), book)
  } catch (cause) {
    throw new Error(`No se pudo guardar "${book.title}" en favoritos.`, {
      cause,
    })
  }
}

/**
 * Elimina un libro de los favoritos del usuario indicado.
 * Borrar una clave inexistente no es un error.
 *
 * @throws Error si el borrado falla.
 */
export async function removeFavourite(
  userId: string,
  bookId: string,
): Promise<void> {
  try {
    await remove(ref(db, `${favouritesPath(userId)}/${toKey(bookId)}`))
  } catch (cause) {
    throw new Error('No se pudo eliminar el libro de favoritos.', { cause })
  }
}

/**
 * Devuelve los libros guardados en favoritos por el usuario indicado.
 *
 * @throws Error si la lectura falla.
 */
export async function getFavourites(userId: string): Promise<Book[]> {
  let value: unknown

  try {
    const snapshot = await get(ref(db, favouritesPath(userId)))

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
