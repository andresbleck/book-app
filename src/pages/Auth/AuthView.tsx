// Interfaz de Auth.

import { useAuthViewModel } from './useAuthViewModel'
import './AuthView.css'

function AuthView() {
  const {
    email,
    setEmail,
    password,
    setPassword,
    mode,
    loading,
    error,
    handleSubmit,
    toggleMode,
  } = useAuthViewModel()

  const isLogin = mode === 'login'
  const title = isLogin ? 'Login' : 'Create Account'

  return (
    <main className="auth">
      <h1 className="auth__title">{title}</h1>

      <form
        className="auth__form"
        onSubmit={(event) => {
          event.preventDefault()
          void handleSubmit()
        }}
      >
        <label className="auth__label" htmlFor="auth-email">
          Email
        </label>
        <input
          className="auth__input"
          id="auth-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
        />

        <label className="auth__label" htmlFor="auth-password">
          Password
        </label>
        <input
          className="auth__input"
          id="auth-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete={isLogin ? 'current-password' : 'new-password'}
        />

        {error && (
          <p className="auth__error" role="alert">
            {error}
          </p>
        )}

        <button className="auth__submit" type="submit" disabled={loading}>
          {loading ? 'Please wait…' : title}
        </button>
      </form>

      <button className="auth__toggle" type="button" onClick={toggleMode}>
        {isLogin
          ? 'No account yet? Create one'
          : 'Already have an account? Login'}
      </button>
    </main>
  )
}

export default AuthView
