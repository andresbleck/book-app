import { useState, type FormEvent } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Header.css'

function Header() {
  const [term, setTerm] = useState('')
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  // La búsqueda viaja en la URL: así el Header no necesita conocer el estado
  // de ninguna pantalla y funciona igual desde cualquier ruta.
  function handleSubmit(event: FormEvent) {
    event.preventDefault()

    const cleanTerm = term.trim()
    navigate(cleanTerm ? `/?q=${encodeURIComponent(cleanTerm)}` : '/')
  }

  async function handleLogout() {
    try {
      await logout()
      // Fuera de una pantalla protegida antes de que la guarda de ruta actúe.
      navigate('/')
    } catch (cause) {
      console.error('[Header] no se pudo cerrar la sesión:', cause)
    }
  }

  return (
    <header className="header">
      <nav className="header__nav">
        <NavLink to="/" className="header__link">
          Home
        </NavLink>
        <NavLink to="/favourites" className="header__link">
          Favourites
        </NavLink>
      </nav>

      <form className="header__search" onSubmit={handleSubmit}>
        <input
          type="search"
          className="header__input"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Search books"
          aria-label="Search books"
        />
        <button type="submit" className="header__button">
          Search
        </button>
      </form>

      <div className="header__auth">
        {user ? (
          <>
            <span className="header__user">{user.email}</span>
            <button
              type="button"
              className="header__logout"
              onClick={() => void handleLogout()}
            >
              Logout
            </button>
          </>
        ) : (
          <NavLink to="/auth" className="header__link">
            Login
          </NavLink>
        )}
      </div>
    </header>
  )
}

export default Header
