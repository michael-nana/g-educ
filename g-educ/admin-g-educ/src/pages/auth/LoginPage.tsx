import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import axios from 'axios'

import { useAuth } from '../../context/AuthContext'
import type { ApiErrorResponse } from '../../services/auth.types'

import './LoginPage.css'

const ROLES = ['Administrateur', 'Enseignant', 'Modérateur']

function EmailIcon() {
  return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M3 3l18 18" />}
    </svg>
  )
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, isAuthenticated } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }


  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setError('')
    setLoading(true)

    try {
      await login(email.trim().toLowerCase(), password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      console.error('[LOGIN PAGE] Erreur de connexion :', err)
      if (err instanceof Error && err.message.startsWith('Accès refusé')) {
        setError(err.message)
      } else if (axios.isAxiosError<ApiErrorResponse>(err)) {
        const message = err.response?.data?.message

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message || 'Connexion impossible. Vérifiez vos identifiants.',
        )
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Une erreur inattendue est survenue.',
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-frame">
        <header className="login-logo">G-educ</header>

        <section className="login-hero">
          <h1>
            Back-office
            <em>de la plateforme.</em>
          </h1>
          <p>
            Contenus, événements, modération et comptes des 13 classes, de la
            6e à la Terminale.
          </p>
        </section>

        <ul className="login-roles">
          {ROLES.map((role) => (
            <li key={role}>{role}</li>
          ))}
        </ul>

        <section className="login-card">
          <h2>Connexion</h2>
          <p className="login-card-intro">
            Réservée au personnel. Les comptes sont créés par un administrateur.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="email">Adresse email</label>
              <div className="login-input">
                <span className="login-input-icon"><EmailIcon /></span>
                <input id="email" type="email" inputMode="email" placeholder="nom@exemple.com" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" autoCapitalize="none" required />
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="password">Mot de passe</label>

              <div className="login-input">
                <span className="login-input-icon"><LockIcon /></span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Votre mot de passe"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  minLength={8}
                  maxLength={72}
                  required
                />
                <button
                  type="button"
                  className="login-eye"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={
                    showPassword
                      ? 'Masquer le mot de passe'
                      : 'Afficher le mot de passe'
                  }
                >
                  <EyeIcon off={showPassword} />
                </button>
              </div>
            </div>

            <div className="login-options">
              <label className="login-check">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                />
                <span>Rester connecté</span>
              </label>

              <button type="button" className="login-forgot">
                Mot de passe oublié
              </button>
            </div>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password}
            >
              {loading ? 'Connexion en cours...' : 'Se connecter'}
            </button>
          </form>

          <p className="login-note">
            Première connexion : tu devras remplacer ton mot de passe
            temporaire. Après 5 échecs, le compte est bloqué un moment.
          </p>
        </section>
      </div>
    </main>
  )
}