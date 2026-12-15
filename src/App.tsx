import { useEffect, useState } from 'react'
import TopBar from './components/TopBar'
import TypingTest from './components/TypingTest'
import Garage from './components/Garage'
import Leaderboards from './components/Leaderboards'
import AdminPanel from './components/AdminPanel'
import AuthPage from './auth/AuthPage'
import AccountSettings from './auth/AccountSettings'
import { useAuth } from './auth/useAuth'
import { supabase } from './lib/supabase'

type AppPage = 'garage' | 'race' | 'leaderboards' | 'admin'

export default function App() {
  const [page, setPage] = useState<AppPage>('garage')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const { loading, user, passwordRecovery, finishPasswordRecovery } = useAuth()

  useEffect(() => {
    let cancelled = false
    setIsAdmin(false)

    if (!user || !supabase) return

    void supabase.functions.invoke('crate-admin', {
      body: { action: 'whoami' },
    }).then(({ data, error }) => {
      if (cancelled) return
      setIsAdmin(!error && data?.is_admin === true)
    }).catch(() => {
      if (!cancelled) setIsAdmin(false)
    })

    return () => { cancelled = true }
  }, [user?.id])

  useEffect(() => {
    if (!isAdmin && page === 'admin') setPage('garage')
  }, [isAdmin, page])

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
        isAdmin={isAdmin}
        onNavigate={setPage}
        onSettingsClick={() => setSettingsOpen(true)}
      />
      {page === 'garage' ? (
        <Garage />
      ) : page === 'race' ? (
        <main className="app">
          <TypingTest />
        </main>
      ) : page === 'leaderboards' ? (
        <Leaderboards />
      ) : isAdmin ? (
        <AdminPanel onOpenGarage={() => setPage('garage')} />
      ) : (
        <Garage />
      )}
      {settingsOpen && user && (
        <AccountSettings onClose={() => setSettingsOpen(false)} />
      )}
    </>
  )
}
