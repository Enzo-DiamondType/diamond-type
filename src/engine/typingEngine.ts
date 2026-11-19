export const IDLE_LIMIT_MS = 12000

export type KeystrokeRecord = {
  key: string
  time: number
  correct: boolean
}

export type TypingState = {
  text: string
  position: number // how many characters have been typed correctly
  hasError: boolean // true while waiting for the right key after a mistake
  totalKeystrokes: number
  correctKeystrokes: number
  startTime: number | null // set at GO
  endTime: number | null // set when the racer finishes or is disqualified
  disqualified: boolean
  log: KeystrokeRecord[]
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
    log: [],
  }
}

// Called at GO. The race clock starts here, not at the first keystroke.
export function startRace(state: TypingState, now: number): TypingState {
  return { ...state, startTime: now }
}

export function applyKey(state: TypingState, key: string, now: number): TypingState {
  if (state.startTime === null || state.endTime !== null) return state
  if (key.length !== 1) return state // ignores Shift, Backspace, arrows, etc.

  const correct = key === state.text[state.position]
  const position = correct ? state.position + 1 : state.position

  return {
    ...state,
    position,
    hasError: !correct,
    totalKeystrokes: state.totalKeystrokes + 1,
    correctKeystrokes: state.correctKeystrokes + (correct ? 1 : 0),
    endTime: position === state.text.length ? now : null,
    log: [...state.log, { key, time: now, correct }],
  }
}

// Disqualifies the racer if they go too long without typing.
export function checkIdle(state: TypingState, now: number): TypingState {
  if (state.startTime === null || state.endTime !== null) return state
  const lastActivity =
    state.log.length > 0 ? state.log[state.log.length - 1].time : state.startTime
  if (now - lastActivity < IDLE_LIMIT_MS) return state
  return { ...state, disqualified: true, endTime: now }
}

export function getStats(state: TypingState, now: number): Stats {
  const accuracy =
    state.totalKeystrokes === 0
      ? 100
      : (state.correctKeystrokes / state.totalKeystrokes) * 100
  const progress =
    state.text.length === 0 ? 0 : state.position / state.text.length

  if (state.startTime === null) return { wpm: 0, accuracy, progress }

  const end = state.endTime ?? Math.max(now, state.startTime)
  const elapsedMs = end - state.startTime
  // Skip the first second so the live number doesn't spike.
  if (state.endTime === null && elapsedMs < 1000) {
    return { wpm: 0, accuracy, progress }
  }

  const minutes = elapsedMs / 60000
  const wpm = minutes > 0 ? state.position / 5 / minutes : 0
  return { wpm, accuracy, progress }
}
