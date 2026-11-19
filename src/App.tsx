import { useState } from 'react'
import TopBar from './components/TopBar'
import TypingTest from './components/TypingTest'
import AuthPage from './auth/AuthPage'
import AccountSettings from './auth/AccountSettings'
import { useAuth } from './auth/AuthContext'

export default function App() {
  const [authOpen, setAuthOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { loading, user } = useAuth()

  if (loading) {
    return <div className="app-loading">Loading Diamond Type…</div>
  }

  return (
    <>
      <TopBar
        onAuthClick={() => setAuthOpen(true)}
        onSettingsClick={() => setSettingsOpen(true)}
      />
      {authOpen && !user ? (
        <AuthPage onBack={() => setAuthOpen(false)} />
      ) : (
        <main className="app">
          <TypingTest />
        </main>
      )}
      {settingsOpen && user && (
        <AccountSettings onClose={() => setSettingsOpen(false)} />
      )}
    </>
  )
}
