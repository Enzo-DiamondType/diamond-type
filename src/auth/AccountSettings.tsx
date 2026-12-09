import { useAuth } from './useAuth'
import './AccountSettings.css'

export default function AccountSettings({ onClose }: { onClose: () => void }) {
  const { username } = useAuth()

  return (
    <div className="settings-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="settings-card" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <button type="button" className="settings-close" onClick={onClose} aria-label="Close settings">×</button>
        <p className="settings-eyebrow">YOUR ACCOUNT</p>
        <h2 id="settings-title">Account settings</h2>
        <label>Username</label>
        <div className="settings-readonly">{username || 'Player'}</div>
        <p className="settings-help">Email verification and password recovery are paused while we finish the secure backend flow.</p>
        <button type="button" onClick={onClose}>Done</button>
      </section>
    </div>
  )
}
