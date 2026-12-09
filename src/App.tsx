import { useState } from 'react'
import TopBar from './components/TopBar'
import TypingTest from './components/TypingTest'
import Garage from './components/Garage'
import AuthPage from './auth/AuthPage'
import AccountSettings from './auth/AccountSettings'
import { useAuth } from './auth/AuthContext'

type AppPage = 'garage' | 'race'

export default function App() {
  const [page, setPage] = useState<AppPage>('garage')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { loading, user, passwordRecovery, finishPasswordRecovery } = useAuth()

  if (loading) {
    return <div className="app-loading">Loading Diamond Type…</div>
  }

  if (passwordRecovery) {
    return (
      <AuthPage
        passwordRecovery
        onBack={() => {
          window.history.replaceState({}, '', window.location.pathname)
          finishPasswordRecovery()
        }}
      />
    )
  }

  // A valid session is required to enter any game page. Signing out returns
  // here automatically when Supabase emits the SIGNED_OUT auth event.
  if (!user) {
    return <AuthPage onBack={() => setPage('garage')} />
  }

  return (
    <>
      <TopBar
        activePage={page}
        onNavigate={setPage}
        onSettingsClick={() => setSettingsOpen(true)}
      />
      {page === 'garage' ? (
        <Garage />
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
