import { useState, type FormEvent } from 'react'
import { useAuth } from './useAuth'
import './AuthPage.css'

type Mode = 'login' | 'signup'

export default function AuthPage({
  onBack,
  passwordRecovery = false,
}: {
  onBack: () => void
  passwordRecovery?: boolean
}) {
  const {
    signIn,
    signUp,
    configured,
    completePasswordReset,
  } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setSuccess(false)
    try {
      if (passwordRecovery) {
        if (password !== confirmPassword) throw new Error('The passwords do not match.')
        await completePasswordReset(password)
        setSuccess(true)
        setMessage('Your password has been updated. You can continue to Diamond Type.')
        return
      }

      if (mode === 'login') {
        await signIn(username, password)
        onBack()
      } else {
        await signUp(username, displayName, password)
        onBack()
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const title = passwordRecovery
    ? 'Choose a new password'
    : mode === 'login'
      ? 'Sign in to your account'
      : 'Create your racer account'

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-mark">◆</div>
        <p className="auth-eyebrow">WELCOME TO</p>
        <h1>Diamond Type</h1>
        <p className="auth-subtitle">{title}</p>

        {!configured && (
          <div className="auth-message error">
            Supabase environment variables are missing from this preview build. Check the Cloudflare Preview build variables.
          </div>
        )}

        {!passwordRecovery && (
          <div className="auth-tabs">
            <button type="button" className={mode === 'login' ? 'selected' : ''} onClick={() => { setMode('login'); setMessage(''); setSuccess(false) }}>Log in</button>
            <button type="button" className={mode === 'signup' ? 'selected' : ''} onClick={() => { setMode('signup'); setMessage(''); setSuccess(false) }}>Sign up</button>
          </div>
        )}

        <form onSubmit={submit}>
          {passwordRecovery ? (
            <>
              <label htmlFor="auth-password">New password</label>
              <input id="auth-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" required />
              <label htmlFor="auth-confirm-password">Confirm new password</label>
              <input id="auth-confirm-password" type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Enter it again" required />
            </>
          ) : (
            <>
              <label htmlFor="auth-username">Account handle</label>
              <input id="auth-username" autoComplete="username" minLength={3} maxLength={20} pattern="[A-Za-z0-9_]+" value={username} onChange={e => setUsername(e.target.value)} placeholder="Choose a permanent handle" required />
              {mode === 'signup' && <>
                <label htmlFor="auth-display-name">Display name</label>
                <input id="auth-display-name" autoComplete="nickname" maxLength={24} value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="What other racers will see" required />
              </>}
              <label htmlFor="auth-password">Password</label>
              <input id="auth-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" required />
            </>
          )}

          {message && <div className={success ? 'auth-message success' : 'auth-message error'} role={success ? 'status' : 'alert'}>{message}</div>}

          {success && passwordRecovery ? (
            <button className="auth-submit" type="button" onClick={onBack}>Continue to Diamond Type</button>
          ) : (
            <button className="auth-submit" type="submit" disabled={busy || !configured}>{busy ? 'Please wait…' : passwordRecovery ? 'Update password' : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create account' : 'Send reset link'}</button>
          )}
        </form>

        <p className="auth-footnote">Your account handle is permanent (3–20 letters, numbers, or underscores). Your display name can be changed later.</p>
      </section>
    </main>
  )
}
