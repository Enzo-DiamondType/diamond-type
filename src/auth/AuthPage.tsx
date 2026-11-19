import { useState, type FormEvent } from 'react'
import { useAuth } from './AuthContext'
import './AuthPage.css'

type Mode = 'login' | 'signup'

export default function AuthPage({ onBack }: { onBack: () => void }) {
  const { signIn, signUp, configured } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [recoveryEmail, setRecoveryEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      if (mode === 'login') await signIn(username, password)
      else await signUp(username, password, recoveryEmail)
      onBack()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <button type="button" className="auth-back" onClick={onBack}>← Back to race</button>
        <div className="auth-mark">◆</div>
        <p className="auth-eyebrow">WELCOME TO</p>
        <h1>Diamond Type</h1>
        <p className="auth-subtitle">{mode === 'login' ? 'Sign in to your account' : 'Create your racer account'}</p>

        {!configured && (
          <div className="auth-message error">
            Supabase environment variables are missing from this preview build. Check the Cloudflare Preview build variables.
          </div>
        )}

        <div className="auth-tabs">
          <button type="button" className={mode === 'login' ? 'selected' : ''} onClick={() => { setMode('login'); setMessage('') }}>Log in</button>
          <button type="button" className={mode === 'signup' ? 'selected' : ''} onClick={() => { setMode('signup'); setMessage('') }}>Sign up</button>
        </div>

        <form onSubmit={submit}>
          <label htmlFor="auth-username">Username</label>
          <input id="auth-username" autoComplete="username" minLength={3} maxLength={20} value={username} onChange={e => setUsername(e.target.value)} placeholder="Your racer name" required />
          <label htmlFor="auth-password">Password</label>
          <input id="auth-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" required />
          {mode === 'signup' && (
            <>
              <label htmlFor="auth-email">Recovery email <span>(optional)</span></label>
              <input id="auth-email" type="email" autoComplete="email" value={recoveryEmail} onChange={e => setRecoveryEmail(e.target.value)} placeholder="you@example.com" />
              <p className="auth-note">Adding an email now stores it on your account. Email-based password recovery will be enabled in a later secure backend step.</p>
            </>
          )}
          {message && <div className="auth-message error" role="alert">{message}</div>}
          <button className="auth-submit" type="submit" disabled={busy || !configured}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
        </form>
        <p className="auth-footnote">Usernames: 3–20 letters, numbers, or underscores.</p>
      </section>
    </main>
  )
}
