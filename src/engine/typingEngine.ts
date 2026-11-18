export type KeystrokeRecord = {
  key: string
  time: number
}

export type TypingState = {
  text: string
  typed: string // everything the player has typed so far, mistakes included
  correctCount: number // how many characters from the start are correct in a row
  totalKeystrokes: number
  correctKeystrokes: number
  startTime: number | null
  endTime: number | null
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
    typed: '',
    correctCount: 0,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    startTime: null,
    endTime: null,
    log: [],
  }
}

// Counts how many characters at the start of `typed` match `text`.
function countCorrect(text: string, typed: string): number {
  let count = 0
  while (count < typed.length && typed[count] === text[count]) {
    count++
  }
  return count
}

export function applyKey(state: TypingState, key: string, now: number): TypingState {
  if (state.endTime !== null) return state // race is over

  if (key === 'Backspace') {
    if (state.typed.length === 0) return state
    const typed = state.typed.slice(0, -1)
    return {
      ...state,
      typed,
      correctCount: countCorrect(state.text, typed),
      log: [...state.log, { key, time: now }],
    }
  }

  if (key.length !== 1) return state // ignore Shift, Enter, arrows, etc.
  if (state.typed.length >= state.text.length) return state

  // Once there is a mistake, nothing counts as correct until it is erased.
  const hasMistake = state.correctCount < state.typed.length
  const expected = state.text[state.typed.length]
  const isCorrect = !hasMistake && key === expected
  const typed = state.typed + key

  return {
    ...state,
    typed,
    correctCount: countCorrect(state.text, typed),
    totalKeystrokes: state.totalKeystrokes + 1,
    correctKeystrokes: state.correctKeystrokes + (isCorrect ? 1 : 0),
    startTime: state.startTime ?? now,
    endTime: typed === state.text ? now : null,
    log: [...state.log, { key, time: now }],
  }
}

export function getStats(state: TypingState, now: number): Stats {
  const accuracy =
    state.totalKeystrokes === 0
      ? 100
      : (state.correctKeystrokes / state.totalKeystrokes) * 100
  const progress =
    state.text.length === 0 ? 0 : state.correctCount / state.text.length

  if (state.startTime === null) return { wpm: 0, accuracy, progress }

  const end = state.endTime ?? Math.max(now, state.startTime)
  const elapsedMs = end - state.startTime
  // Skip the first second so WPM doesn't spike to a silly number.
  if (state.endTime === null && elapsedMs < 1000) {
    return { wpm: 0, accuracy, progress }
  }

  const minutes = elapsedMs / 60000
  const wpm = minutes > 0 ? state.correctCount / 5 / minutes : 0
  return { wpm, accuracy, progress }
}
