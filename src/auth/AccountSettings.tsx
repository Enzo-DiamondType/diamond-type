import { useState, type FormEvent } from 'react'
import { useAuth } from './AuthContext'
import './AccountSettings.css'

export default function AccountSettings({ onClose }: { onClose: () => void }) {
  const { username, user, updateRecoveryEmail } = useAuth()
  const [email, setEmail] = useState(
    typeof user?.email === 'string' && !user.email.toLowerCase().endsWith('@example.com')
      ? user.email
      : typeof user?.user_metadata?.pending_recovery_email === 'string'
        ? user.user_metadata.pending_recovery_email
        : typeof user?.user_metadata?.recovery_email === 'string'
          ? user.user_metadata.recovery_email
          : '',
  )
  const [currentPassword, setCurrentPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setSuccess(false)
    try {
      await updateRecoveryEmail(email, currentPassword)
      setSuccess(true)
      setMessage('Verification email requested. Open the message sent to your new address and confirm it. The address will not be usable for password resets until verified.')
      setCurrentPassword('')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not request email verification.')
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
        <p className="settings-help">Username changes are temporarily unavailable while account security is being completed.</p>
        <form onSubmit={save}>
          <label htmlFor="recovery-email">Recovery email</label>
          <input id="recovery-email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required />
          <p className="settings-help">A verification message will be sent to this address. It becomes your recovery email only after you confirm it.</p>
          <label htmlFor="current-password">Current password</label>
          <input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} required />
          {message && <p className={`settings-message ${success ? 'success' : 'error'}`} role={success ? 'status' : 'alert'}>{message}</p>}
          <button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Verify recovery email'}</button>
        </form>
      </section>
    </div>
  )
}
