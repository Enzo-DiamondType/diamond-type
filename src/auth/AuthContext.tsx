import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  AuthContext,
  type AuthValue,
  type PlayerData,
  type ProfileRow,
  type WalletRow,
  type StatsRow,
  type ProgressionRow,
  type PlayerCar,
} from './useAuth'

const LOGIN_DOMAIN = 'example.com'

function loginAddress(username: string) {
  return username.trim().toLowerCase() + '@' + LOGIN_DOMAIN
}

function validateUsername(username: string) {
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    throw new Error('Usernames must be 3–20 characters and use only letters, numbers, or underscores.')
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [passwordRecovery, setPasswordRecovery] = useState(
    () => new URLSearchParams(window.location.search).get('password-recovery') === '1',
  )
  const [playerData, setPlayerData] = useState<PlayerData | null>(null)
  const [playerDataLoading, setPlayerDataLoading] = useState(false)
  const [playerDataError, setPlayerDataError] = useState<string | null>(null)
  const dataRequestId = useRef(0)

  const loadPlayerData = useCallback(async (userId: string) => {
    const requestId = dataRequestId.current + 1
    dataRequestId.current = requestId
    setPlayerDataLoading(true)
    setPlayerDataError(null)

    try {
      if (!supabase) throw new Error('Supabase is not configured yet.')

      const [profileResult, walletResult, statsResult, progressionResult, carsResult] =
        await Promise.all([
          supabase.from('profiles').select('id, username, recovery_email').eq('id', userId).maybeSingle(),
          supabase.from('player_wallets').select('coins, gems').eq('user_id', userId).maybeSingle(),
          supabase.from('player_stats').select('races_completed, wins, total_chars, correct_chars, best_wpm, average_wpm, last_race_at').eq('user_id', userId).maybeSingle(),
          supabase.from('player_progression').select('xp, level, season_id, season_xp').eq('user_id', userId).maybeSingle(),
          supabase.from('player_cars').select('id, car_id, acquired_at, acquisition_source, is_equipped').eq('user_id', userId).order('acquired_at', { ascending: true }),
        ])

      const firstError = [
        profileResult.error,
        walletResult.error,
        statsResult.error,
        progressionResult.error,
        carsResult.error,
      ].find(Boolean)

      if (firstError) throw firstError
      if (
        !profileResult.data ||
        !walletResult.data ||
        !statsResult.data ||
        !progressionResult.data ||
        !carsResult.data
      ) {
        throw new Error('Your player data is incomplete. Please refresh or contact support.')
      }

      if (dataRequestId.current !== requestId) return

      setPlayerData({
        profile: profileResult.data as ProfileRow,
        wallet: walletResult.data as WalletRow,
        stats: statsResult.data as StatsRow,
        progression: progressionResult.data as ProgressionRow,
        cars: carsResult.data as PlayerCar[],
      })
    } catch (cause) {
      if (dataRequestId.current !== requestId) return
      setPlayerData(null)
      setPlayerDataError(
        cause instanceof Error ? cause.message : 'Could not load your saved player data.',
      )
    } finally {
      if (dataRequestId.current === requestId) setPlayerDataLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let disposed = false
    let authEventReceived = false

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      authEventReceived = true
      setSession(nextSession)
      setLoading(false)

      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)

      if (nextSession?.user.id) {
        void loadPlayerData(nextSession.user.id)
      } else {
        dataRequestId.current += 1
        setPlayerData(null)
        setPlayerDataError(null)
        setPlayerDataLoading(false)
      }
    })

    // INITIAL_SESSION normally supplies the persisted session. This fallback
    // cannot overwrite a newer sign-in/sign-out event if it resolves later.
    void supabase.auth.getSession().then(({ data: sessionData, error }) => {
      if (disposed || authEventReceived) return
      if (error) console.error('Could not restore session:', error.message)
      setSession(sessionData.session)
      setLoading(false)
      if (sessionData.session?.user.id) {
        void loadPlayerData(sessionData.session.user.id)
      }
    })

    return () => {
      disposed = true
      data.subscription.unsubscribe()
    }
  }, [loadPlayerData])

  const userId = session?.user.id ?? null

  const refreshPlayerData = useCallback(async () => {
    if (!userId) {
      dataRequestId.current += 1
      setPlayerData(null)
      setPlayerDataError(null)
      setPlayerDataLoading(false)
      return
    }
    await loadPlayerData(userId)
  }, [userId, loadPlayerData])

  const value = useMemo<AuthValue>(() => {
    const user = session?.user ?? null
    const metadataUsername =
      typeof user?.user_metadata?.username === 'string'
        ? user.user_metadata.username
        : null

    return {
      session,
      user,
      username: playerData?.profile.username ?? metadataUsername,
      loading,
      configured: isSupabaseConfigured,
      passwordRecovery,
      playerData,
      playerDataLoading,
      playerDataError,
      refreshPlayerData,
      async signIn(usernameInput, password) {
        if (!supabase) throw new Error('Supabase is not configured yet.')
        validateUsername(usernameInput)
        const { data, error } = await supabase.functions.invoke('username-sign-in', {
          body: { username: usernameInput.trim().toLowerCase(), password },
        })
        if (error) throw error
        if (!data?.access_token || !data?.refresh_token) {
          throw new Error(data?.error || 'Unable to sign in. Check your username and password.')
        }
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: data.access_token,
          refresh_token: data.refresh_token,
        })
        if (sessionError) throw sessionError
      },
      async signUp(usernameInput, password, recoveryEmail) {
        if (!supabase) throw new Error('Supabase is not configured yet.')
        validateUsername(usernameInput)
        if (password.length < 8) throw new Error('Your password must be at least 8 characters.')
        const email = recoveryEmail?.trim()
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          throw new Error('Enter a valid recovery email or leave it blank.')
        }

        const { data, error } = await supabase.auth.signUp({
          email: loginAddress(usernameInput),
          password,
          options: {
            data: {
              username: usernameInput.trim().toLowerCase(),
              recovery_email: null,
              pending_recovery_email: email || null,
            },
          },
        })
        if (error) throw error
        if (!data.session) {
          throw new Error('Your account was created, but automatic sign-in did not complete. Try logging in.')
        }
      },
      async requestPasswordReset(usernameInput) {
        if (!supabase) throw new Error('Supabase is not configured yet.')
        validateUsername(usernameInput)
        const { error } = await supabase.functions.invoke('request-password-reset', {
          body: {
            username: usernameInput.trim(),
            redirectTo: window.location.origin + '/?password-recovery=1',
          },
        })
        if (error) throw error
      },
      async completePasswordReset(password) {
        if (!supabase) throw new Error('Supabase is not configured yet.')
        if (password.length < 8) throw new Error('Your password must be at least 8 characters.')
        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error
      },
      finishPasswordRecovery() {
        setPasswordRecovery(false)
      },
      async signOut() {
        if (!supabase) return
        const { error } = await supabase.auth.signOut()
        if (error) throw error
      },
      async updateUsername(nextUsername) {
        if (!supabase || !user) throw new Error('You must be logged in.')
        validateUsername(nextUsername)
        const { error } = await supabase.auth.updateUser({
          data: { username: nextUsername.trim().toLowerCase() },
        })
        if (error) throw error
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ username: nextUsername.trim().toLowerCase(), updated_at: new Date().toISOString() })
          .eq('id', user.id)
        if (profileError) throw profileError
        await refreshPlayerData()
      },
      async updateRecoveryEmail(emailInput, currentPassword) {
        if (!supabase || !user?.email) throw new Error('You must be logged in.')
        const email = emailInput.trim().toLowerCase()
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          throw new Error('Enter a valid email address.')
        }
        if (!currentPassword) throw new Error('Enter your current password to verify this change.')
        const accountUsername =
          typeof user.user_metadata?.username === 'string'
            ? user.user_metadata.username
            : ''
        if (!accountUsername) throw new Error('Your account username could not be verified. Please sign out and sign in again.')

        const { data: reauthData, error: reauthError } = await supabase.functions.invoke('username-sign-in', {
          body: { username: accountUsername, password: currentPassword },
        })
        if (reauthError || !reauthData?.access_token || !reauthData?.refresh_token) {
          throw new Error('Your current password is incorrect.')
        }
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: reauthData.access_token,
          refresh_token: reauthData.refresh_token,
        })
        if (sessionError) throw sessionError
        const { error } = await supabase.auth.updateUser(
          { email },
          { emailRedirectTo: window.location.origin + '/?email-verified=1' },
        )
        if (error) throw error
      },
    }
  }, [
    session,
    loading,
    passwordRecovery,
    playerData,
    playerDataLoading,
    playerDataError,
    refreshPlayerData,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
