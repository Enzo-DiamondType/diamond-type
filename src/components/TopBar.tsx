import { useState } from 'react'
import { useAuth } from '../auth/useAuth'
import './TopBar.css'

type AppPage = 'garage' | 'race' | 'shop' | 'leaderboards' | 'admin'

type Props = {
  activePage: AppPage
  onNavigate: (page: AppPage) => void
  isAdmin: boolean
  onSettingsClick: () => void
}

export default function TopBar({ activePage, onNavigate, onSettingsClick, isAdmin }: Props) {
  const { username, displayName, signOut } = useAuth()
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
          <button
            type="button"
            className={activePage === 'garage' ? 'nav-btn active' : 'nav-btn'}
            aria-current={activePage === 'garage' ? 'page' : undefined}
            onClick={() => onNavigate('garage')}
          >
            Garage
          </button>
          <button
            type="button"
            className={activePage === 'race' ? 'nav-btn active' : 'nav-btn'}
            aria-current={activePage === 'race' ? 'page' : undefined}
            onClick={() => onNavigate('race')}
          >
            Race
          </button>
          <button
            type="button"
            className={activePage === 'shop' ? 'nav-btn active' : 'nav-btn'}
            aria-current={activePage === 'shop' ? 'page' : undefined}
            onClick={() => onNavigate('shop')}
          >
            Shop
          </button>
          <button
            type="button"
            className={activePage === 'leaderboards' ? 'nav-btn active' : 'nav-btn'}
            aria-current={activePage === 'leaderboards' ? 'page' : undefined}
            onClick={() => onNavigate('leaderboards')}
          >
            Leaderboards
          </button>
          {isAdmin && (
            <button
              type="button"
              className={activePage === 'admin' ? 'nav-btn active admin-nav-btn' : 'nav-btn admin-nav-btn'}
              aria-current={activePage === 'admin' ? 'page' : undefined}
              onClick={() => onNavigate('admin')}
            >
              Admin
            </button>
          )}
        </nav>

        <div className="topbar-actions">
          <div className="account-menu-wrap">
            <button
              type="button"
              className="account-trigger"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="account-avatar">{(displayName || 'P').slice(0, 1).toUpperCase()}</span>
              <span>{displayName || 'Player'}</span>
              <span aria-hidden="true">⌄</span>
            </button>
            {menuOpen && (
              <div className="account-dropdown">
                <div className="account-dropdown-name"><strong>{displayName || 'Player'}</strong><small>@{username || 'player'}</small></div>
                <button type="button" onClick={() => { setMenuOpen(false); onSettingsClick() }}>Account settings</button>
                <button type="button" onClick={handleSignOut}>Log out</button>
                {error && <p className="account-error">{error}</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
