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
  signIn: (username: string, password: string) => Promise<void>
  signUp: (username: string, password: string, recoveryEmail?: string) => Promise<void>
  signOut: () => Promise<void>
  updateUsername: (username: string) => Promise<void>
  updateRecoveryEmail: (email: string) => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)
// Reserved example.com domain keeps username-based login addresses syntactically valid
// without requiring users to own or receive mail at an email address.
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

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error('Could not restore session:', error.message)
      setSession(data.session)
      setLoading(false)
    })

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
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
      async signIn(usernameInput, password) {
        if (!supabase) throw new Error('Supabase is not configured yet.')
        validateUsername(usernameInput)
        const { error } = await supabase.auth.signInWithPassword({
          email: loginAddress(usernameInput),
          password,
        })
        if (error) throw error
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
              username: usernameInput.trim(),
              recovery_email: email || null,
            },
          },
        })
        if (error) throw error
        if (!data.session) {
          throw new Error('Supabase requires email confirmation for this setup. Disable email confirmations in Supabase Authentication settings, then try again.')
        }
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
          email: loginAddress(nextUsername),
          data: { username: nextUsername.trim() },
        })
        if (error) throw error
      },
      async updateRecoveryEmail(emailInput) {
        if (!supabase || !user) throw new Error('You must be logged in.')
        const email = emailInput.trim()
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          throw new Error('Enter a valid email address.')
        }
        const { error: authError } = await supabase.auth.updateUser({
          data: { recovery_email: email || null },
        })
        if (authError) throw authError
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ recovery_email: email || null, updated_at: new Date().toISOString() })
          .eq('id', user.id)
        if (profileError) throw profileError
      },
    }
  }, [session, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
