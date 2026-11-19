import { useState, type FormEvent } from 'react'
import { useAuth } from './AuthContext'
import './AccountSettings.css'

export default function AccountSettings({ onClose }: { onClose: () => void }) {
  const { username, user, updateRecoveryEmail } = useAuth()
  const [email, setEmail] = useState(
    typeof user?.user_metadata?.recovery_email === 'string'
      ? user.user_metadata.recovery_email
      : '',
  )
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function save(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      await updateRecoveryEmail(email)
      setMessage('Recovery email saved to your account.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save your changes.')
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
        <label>Username</label>
        <div className="settings-readonly">{username}</div>
        <p className="settings-help">Username changes need a secure account-management endpoint. We'll add that before enabling changes.</p>
        <form onSubmit={save}>
          <label htmlFor="recovery-email">Recovery email <span>(optional)</span></label>
          <input id="recovery-email" type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" />
          <p className="settings-help">This saves your preferred recovery address to your profile. Password recovery email delivery is not enabled yet.</p>
          {message && <p className="settings-message" role="status">{message}</p>}
          <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </form>
      </section>
    </div>
  )
}
