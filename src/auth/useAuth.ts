import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'

export type ProfileRow = {
  id: string
  username: string
  recovery_email: string | null
}

export type WalletRow = {
  coins: number
  gems: number
}

export type StatsRow = {
  races_completed: number
  wins: number
  total_chars: number
  correct_chars: number
  best_wpm: number
  average_wpm: number
  last_race_at: string | null
}

export type ProgressionRow = {
  xp: number
  level: number
  season_id: string | null
  season_xp: number
}

export type PlayerCar = {
  id: string
  car_id: string
  acquired_at: string
  acquisition_source: string
  is_equipped: boolean
}

export type PlayerData = {
  profile: ProfileRow
  wallet: WalletRow
  stats: StatsRow
  progression: ProgressionRow
  cars: PlayerCar[]
}

export type AuthValue = {
  session: Session | null
  user: User | null
  username: string | null
  loading: boolean
  configured: boolean
  passwordRecovery: boolean
  playerData: PlayerData | null
  playerDataLoading: boolean
  playerDataError: string | null
  refreshPlayerData: () => Promise<void>
  signIn: (username: string, password: string) => Promise<void>
  signUp: (username: string, password: string, recoveryEmail?: string) => Promise<void>
  requestPasswordReset: (username: string) => Promise<void>
  completePasswordReset: (password: string) => Promise<void>
  finishPasswordRecovery: () => void
  signOut: () => Promise<void>
  updateUsername: (username: string) => Promise<void>
  updateRecoveryEmail: (email: string, currentPassword: string) => Promise<void>
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
