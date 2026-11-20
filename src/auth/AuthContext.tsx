import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

type AuthValue = {
  session: Session | null
  user: User | null
  username: string | null
  loading: boolean
  configured: boolean
  passwordRecovery: boolean
  signIn: (username: string, password: string) => Promise<void>
  signUp: (username: string, password: string, recoveryEmail?: string) => Promise<void>
  requestPasswordReset: (username: string) => Promise<void>
  completePasswordReset: (password: string) => Promise<void>
  finishPasswordRecovery: () => void
  signOut: () => Promise<void>
  updateUsername: (username: string) => Promise<void>
  updateRecoveryEmail: (email: string, currentPassword: string) => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)
const LOGIN_DOMAIN = 'example.com'

function loginAddress(username: string) {
  return `${username.trim().toLowerCase()}@${LOGIN_DOMAIN}`
}

function validateUsername(username: string) {
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    throw new Error('Usernames must be 3–20 characters and use only letters, numbers, or underscores.')
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [passwordRecovery, setPasswordRecovery] = useState(false)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('password-recovery') === '1') {
      setPasswordRecovery(true)
    }
    const supabaseClient = supabase
    if (!supabaseClient) {
      setLoading(false)
      return
    }

    supabaseClient.auth.getSession().then(({ data, error }) => {
      if (error) console.error('Could not restore session:', error.message)
      setSession(data.session)
      setLoading(false)
    })

    const { data } = supabaseClient.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)

      if (
        (event === 'USER_UPDATED' || event === 'SIGNED_IN' || event === 'INITIAL_SESSION') &&
        nextSession?.user.email
      ) {
        const verifiedEmail = nextSession.user.email
        const userId = nextSession.user.id
        if (!verifiedEmail.toLowerCase().endsWith(`@${LOGIN_DOMAIN}`)) {
          window.setTimeout(() => {
            void supabaseClient
              .from('profiles')
              .update({
                recovery_email: verifiedEmail,
                updated_at: new Date().toISOString(),
              })
              .eq('id', userId)
          }, 0)
        }
      }
    })

    return () => data.subscription.unsubscribe()
  }, [])

  const value = useMemo<AuthValue>(() => {
    const user = session?.user ?? null
    const username =
      typeof user?.user_metadata?.username === 'string'
        ? user.user_metadata.username
        : null

    return {
      session,
      user,
      username,
      loading,
      configured: isSupabaseConfigured,
      passwordRecovery,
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
            redirectTo: `${window.location.origin}/?password-recovery=1`,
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
          { emailRedirectTo: `${window.location.origin}/?email-verified=1` },
        )
        if (error) throw error
      },
    }
  }, [session, loading, passwordRecovery])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
