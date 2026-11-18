import './TopBar.css'

const NAV = [
  { label: 'Race', active: true },
  { label: 'Garage', active: false },
  { label: 'Shop', active: false },
  { label: 'Leaderboards', active: false },
  { label: 'Teams', active: false },
]

export default function TopBar() {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="/" aria-label="Diamond Type home">
          {/* Placeholder logo. We'll replace it with a real one later. */}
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
          <button type="button" className="nav-btn" disabled title="Coming soon">
            Log in
          </button>
          <button type="button" className="signup-btn" disabled title="Coming soon">
            Sign up
          </button>
        </div>
      </div>
    </header>
  )
}
