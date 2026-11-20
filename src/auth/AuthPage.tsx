import { useState, type FormEvent } from 'react'
import { useAuth } from './AuthContext'
import './AuthPage.css'

type Mode = 'login' | 'signup' | 'forgot'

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
    requestPasswordReset,
    completePasswordReset,
  } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [recoveryEmail, setRecoveryEmail] = useState('')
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
      } else if (mode === 'signup') {
        await signUp(username, password, recoveryEmail)
        onBack()
      } else {
        await requestPasswordReset(username)
        setSuccess(true)
        setMessage('If this account has a verified recovery email, a password-reset link will be sent.')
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
      : mode === 'signup'
        ? 'Create your racer account'
        : 'Reset your password'

  return (
    <main className="auth-page">
      <section className="auth-card">
        <button type="button" className="auth-back" onClick={onBack}>← Back to race</button>
        <div className="auth-mark">◆</div>
        <p className="auth-eyebrow">WELCOME TO</p>
        <h1>Diamond Type</h1>
        <p className="auth-subtitle">{title}</p>

        {!configured && (
          <div className="auth-message error">
            Supabase environment variables are missing from this preview build. Check the Cloudflare Preview build variables.
          </div>
        )}

        {!passwordRecovery && mode !== 'forgot' && (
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
              <label htmlFor="auth-username">Username</label>
              <input id="auth-username" autoComplete="username" minLength={3} maxLength={20} value={username} onChange={e => setUsername(e.target.value)} placeholder="Your racer name" required />
              {mode !== 'forgot' && (
                <>
                  <label htmlFor="auth-password">Password</label>
                  <input id="auth-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" required />
                </>
              )}
              {mode === 'signup' && (
                <>
                  <label htmlFor="auth-email">Recovery email <span>(optional)</span></label>
                  <input id="auth-email" type="email" autoComplete="email" value={recoveryEmail} onChange={e => setRecoveryEmail(e.target.value)} placeholder="you@example.com" />
                  <p className="auth-note">You can add and verify this email in Account Settings after creating your account.</p>
                </>
              )}
            </>
          )}

          {message && <div className={`auth-message ${success ? 'success' : 'error'}`} role={success ? 'status' : 'alert'}>{message}</div>}

          {success && passwordRecovery ? (
            <button className="auth-submit" type="button" onClick={onBack}>Continue to Diamond Type</button>
          ) : (
            <button className="auth-submit" type="submit" disabled={busy || !configured}>{busy ? 'Please wait…' : passwordRecovery ? 'Update password' : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create account' : 'Send reset link'}</button>
          )}
        </form>

        {!passwordRecovery && mode === 'login' && (
          <button type="button" className="auth-link" onClick={() => { setMode('forgot'); setMessage(''); setSuccess(false) }}>Forgot password?</button>
        )}
        {!passwordRecovery && mode === 'forgot' && (
          <button type="button" className="auth-link" onClick={() => { setMode('login'); setMessage(''); setSuccess(false) }}>Back to log in</button>
        )}
        <p className="auth-footnote">Usernames: 3–20 letters, numbers, or underscores.</p>
      </section>
    </main>
  )
}
