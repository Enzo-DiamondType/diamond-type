import { useEffect, useState } from 'react'
import TopBar from './components/TopBar'
import TypingTest from './components/TypingTest'
import Garage from './components/Garage'
import Leaderboards from './components/Leaderboards'
import AdminPanel from './components/AdminPanel'
import Shop from './components/Shop'
import AuthPage from './auth/AuthPage'
import AccountSettings from './auth/AccountSettings'
import { useAuth } from './auth/useAuth'
import { supabase } from './lib/supabase'

type AppPage = 'garage' | 'race' | 'shop' | 'leaderboards' | 'admin'
type AdminStatus = { userId: string; isAdmin: boolean }

export default function App() {
  const [page, setPage] = useState<AppPage>('garage')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [adminStatus, setAdminStatus] = useState<AdminStatus | null>(null)
  const { loading, user, passwordRecovery, finishPasswordRecovery } = useAuth()

  useEffect(() => {
    let cancelled = false
    const currentUserId = user?.id
    if (!currentUserId || !supabase) return

    void (async () => {
      try {
        const { data, error } = await supabase.functions.invoke('crate-admin', {
          body: { action: 'whoami' },
        })
        if (cancelled) return
        setAdminStatus({
          userId: currentUserId,
          isAdmin: !error && data?.is_admin === true,
        })
      } catch {
        if (!cancelled) setAdminStatus({ userId: currentUserId, isAdmin: false })
      }
    })()

    return () => { cancelled = true }
  }, [user])

  const isAdmin = Boolean(user && adminStatus?.userId === user.id && adminStatus.isAdmin)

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
      ) : page === 'shop' ? (
        <Shop onOpenGarage={() => setPage('garage')} />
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
