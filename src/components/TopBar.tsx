import { useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import './TopBar.css'

const NAV = [
  { label: 'Race', active: true },
  { label: 'Garage', active: false },
  { label: 'Shop', active: false },
  { label: 'Leaderboards', active: false },
  { label: 'Teams', active: false },
]

type Props = {
  onAuthClick: () => void
  onSettingsClick: () => void
}

export default function TopBar({ onAuthClick, onSettingsClick }: Props) {
  const { user, username, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [error, setError] = useState('')

  async function handleSignOut() {
    setError('')
    try {
      await signOut()
      setMenuOpen(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not log out.')
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="/" aria-label="Diamond Type home">
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M16 2 L30 12 L16 30 L2 12 Z" fill="currentColor" />
            <path d="M16 2 L22 12 L16 30 L10 12 Z" fill="#fff" opacity="0.3" />
          </svg>
          <span className="brand-name">Diamond Type</span>
        </a>

        <nav className="topbar-nav" aria-label="Main">
          {NAV.map((item) => (
            <button
              key={item.label}
              type="button"
              className={item.active ? 'nav-btn active' : 'nav-btn'}
              disabled={!item.active}
              aria-current={item.active ? 'page' : undefined}
              title={item.active ? undefined : 'Coming soon'}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="topbar-actions">
          {user ? (
            <div className="account-menu-wrap">
              <button
                type="button"
                className="account-trigger"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
              >
                <span className="account-avatar">{(username || 'P').slice(0, 1).toUpperCase()}</span>
                <span>{username || 'Player'}</span>
                <span aria-hidden="true">⌄</span>
              </button>
              {menuOpen && (
                <div className="account-dropdown">
                  <div className="account-dropdown-name">{username || 'Player'}</div>
                  <button type="button" onClick={() => { setMenuOpen(false); onSettingsClick() }}>Account settings</button>
                  <button type="button" onClick={handleSignOut}>Log out</button>
                  {error && <p className="account-error">{error}</p>}
                </div>
              )}
            </div>
          ) : (
            <>
              <button type="button" className="nav-btn" onClick={onAuthClick}>Log in</button>
              <button type="button" className="signup-btn" onClick={onAuthClick}>Sign up</button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
