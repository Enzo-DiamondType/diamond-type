
export const IDLE_LIMIT_MS = 12_000

export type TypingState = {
  text: string
  position: number
  hasError: boolean
  totalKeystrokes: number
  correctKeystrokes: number
  startTime: number | null
  endTime: number | null
  disqualified: boolean
  lastActivityTime: number | null
}

export type Stats = {
  wpm: number
  accuracy: number
  progress: number
}

export function createState(text: string): TypingState {
  return {
    text,
    position: 0,
    hasError: false,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    startTime: null,
    endTime: null,
    disqualified: false,
    lastActivityTime: null,
  }
}

export function startRace(state: TypingState, now: number): TypingState {
  if (state.startTime !== null || state.endTime !== null) return state
  return { ...state, startTime: now, lastActivityTime: now }
}

export function applyKey(
  state: TypingState,
  key: string,
  now: number,
): TypingState {
  if (state.startTime === null || state.endTime !== null) return state
  if (key.length !== 1) return state

  const expected = state.text[state.position]
  if (expected === undefined) return state

  const correct = key === expected
  const nextPosition = correct ? state.position + 1 : state.position
  const completed = nextPosition >= state.text.length

  return {
    ...state,
    position: nextPosition,
    hasError: !correct,
    totalKeystrokes: state.totalKeystrokes + 1,
    correctKeystrokes: state.correctKeystrokes + (correct ? 1 : 0),
    lastActivityTime: now,
    endTime: completed ? now : null,
  }
}

export function checkIdle(state: TypingState, now: number): TypingState {
  if (
    state.startTime === null ||
    state.endTime !== null ||
    state.lastActivityTime === null
  ) {
    return state
  }

  if (now - state.lastActivityTime < IDLE_LIMIT_MS) return state

  return {
    ...state,
    disqualified: true,
    endTime: now,
  }
}

export function getStats(state: TypingState, now: number): Stats {
  const accuracy =
    state.totalKeystrokes === 0
      ? 100
      : (state.correctKeystrokes / state.totalKeystrokes) * 100

  const progress =
    state.text.length === 0 ? 0 : state.position / state.text.length

  if (state.startTime === null) {
    return { wpm: 0, accuracy, progress }
  }

  const endTime = state.endTime ?? now
  const elapsedMs = Math.max(0, endTime - state.startTime)
  const elapsedMinutes = elapsedMs / 60_000
  const wpm =
    elapsedMinutes > 0
      ? state.correctKeystrokes / 5 / elapsedMinutes
      : 0

  return {
    wpm: Math.max(0, wpm),
    accuracy,
    progress: Math.min(1, Math.max(0, progress)),
  }
}
