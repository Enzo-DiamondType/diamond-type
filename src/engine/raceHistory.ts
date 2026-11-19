
const STORAGE_KEY = 'diamond-type.recent-race-wpm.v1'
const MAX_RACES = 10
const FALLBACK_WPM = 45

export type RaceHistoryEntry = {
  wpm: number
  completedAt: number
}

function readHistory(): RaceHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter(
        (item): item is RaceHistoryEntry =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as RaceHistoryEntry).wpm === 'number' &&
          Number.isFinite((item as RaceHistoryEntry).wpm) &&
          typeof (item as RaceHistoryEntry).completedAt === 'number',
      )
      .slice(-MAX_RACES)
  } catch {
    return []
  }
}

export function getRecentRaceHistory(): RaceHistoryEntry[] {
  return readHistory()
}

export function getAverageWpm(): number {
  const history = readHistory()
  if (history.length === 0) return FALLBACK_WPM

  const average =
    history.reduce((total, race) => total + race.wpm, 0) / history.length

  return Math.min(180, Math.max(15, average))
}

export function recordCompletedRace(wpm: number): void {
  if (!Number.isFinite(wpm) || wpm <= 0) return

  const history = readHistory()
  history.push({ wpm, completedAt: Date.now() })

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(history.slice(-MAX_RACES)),
    )
  } catch {
    // The race should still work if browser storage is unavailable.
  }
}
