import { useState, type FormEvent } from 'react'
import { useAuth } from './useAuth'
import './AccountSettings.css'

export default function AccountSettings({ onClose }: { onClose: () => void }) {
  const { username, displayName, updateDisplayName } = useAuth()
  const [nextName, setNextName] = useState(displayName || '')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)

  async function saveDisplayName(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setSuccess(false)
    try {
      await updateDisplayName(nextName)
      setSuccess(true)
      setMessage('Your display name has been updated.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update your display name.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="settings-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="settings-card" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <button type="button" className="settings-close" onClick={onClose} aria-label="Close settings">×</button>
        <p className="settings-eyebrow">YOUR ACCOUNT</p>
        <h2 id="settings-title">Account settings</h2>
        <div className="settings-identity">
          <span>Permanent account handle</span>
          <strong>@{username || 'player'}</strong>
          <small>This is your login name and cannot be changed.</small>
        </div>
        <form onSubmit={saveDisplayName}>
          <label htmlFor="settings-display-name">Display name</label>
          <input id="settings-display-name" value={nextName} onChange={event => setNextName(event.target.value)} maxLength={24} minLength={1} required />
          <p className="settings-help">This is the name other racers see. You can change it later.</p>
          {message && <p className={success ? 'settings-message success' : 'settings-message error'} role="status">{message}</p>}
          <button type="submit" disabled={busy || nextName.trim() === (displayName || '').trim()}>{busy ? 'Saving…' : 'Save display name'}</button>
        </form>
        <p className="settings-help">Email verification and password recovery are still paused while we finish the secure email setup.</p>
        <button type="button" className="settings-done" onClick={onClose}>Done</button>
      </section>
    </div>
  )
}
