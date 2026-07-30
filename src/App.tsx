import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import { useAuth } from './context/AuthContext'
import AuthView from './pages/Auth/AuthView'
import HomeView from './pages/Home/HomeView'
import FavouriteView from './pages/Favourites/FavouriteView'

interface GuardProps {
  children: ReactNode
}

/** Solo deja pasar con sesión iniciada; si no, manda al formulario de acceso. */
function RequireAuth({ children }: GuardProps) {
  const { user, authLoading } = useAuth()

  if (authLoading) {
    return null
  }

  // replace evita que el botón atrás devuelva a la ruta protegida.
  return user ? children : <Navigate to="/auth" replace />
}

/** Aparta de /auth a quien ya tiene sesión. */
function RedirectIfLoggedIn({ children }: GuardProps) {
  const { user, authLoading } = useAuth()

  if (authLoading) {
    return null
  }

  return user ? <Navigate to="/" replace /> : children
}

function App() {
  return (
    <div>
      <Header />
      <Routes>
        <Route path="/" element={<HomeView />} />
        <Route
          path="/auth"
          element={
            <RedirectIfLoggedIn>
              <AuthView />
            </RedirectIfLoggedIn>
          }
        />
        <Route
          path="/favourites"
          element={
            <RequireAuth>
              <FavouriteView />
            </RequireAuth>
          }
        />
      </Routes>
    </div>
  )
}

export default App
