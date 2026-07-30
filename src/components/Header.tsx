import { useState, type FormEvent } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import './Header.css'

function Header() {
  const [term, setTerm] = useState('')
  const navigate = useNavigate()

  // La búsqueda viaja en la URL: así el Header no necesita conocer el estado
  // de ninguna pantalla y funciona igual desde cualquier ruta.
  function handleSubmit(event: FormEvent) {
    event.preventDefault()

    const cleanTerm = term.trim()
    navigate(cleanTerm ? `/?q=${encodeURIComponent(cleanTerm)}` : '/')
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
    </header>
  )
}

export default Header
