import { useEffect, useState, type MouseEvent } from 'react'
import {
  applyKey,
  createState,
  getStats,
  startRace,
} from '../engine/typingEngine'

const SAMPLE_TEXT =
  'Diamond Type is built one race at a time. Stay calm, keep your eyes on the words, and let your fingers find their rhythm. Every clean word brings you closer to the finish line.'

export default function TypingTest() {
  const [state, setState] = useState(() => createState(SAMPLE_TEXT))
  const [now, setNow] = useState(0)
  const [countdown, setCountdown] = useState<number | null>(null)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key.length === 1) e.preventDefault()
      const time = performance.now()
      setState((prev) => applyKey(prev, e.key, time))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const started = state.startTime !== null
  const finished = state.endTime !== null
  const running = started && !finished

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setNow(performance.now()), 100)
    return () => window.clearInterval(id)
  }, [running])

  function handleStart(e: MouseEvent<HTMLButtonElement>) {
    e.currentTarget.blur()
    setState(createState(SAMPLE_TEXT))
    setNow(0)
    setCountdown(3)
    window.setTimeout(() => setCountdown(2), 1000)
    window.setTimeout(() => setCountdown(1), 2000)
    window.setTimeout(() => {
      setCountdown(null)
      setState((prev) => startRace(prev, performance.now()))
    }, 3000)
  }

  const stats = getStats(state, now)

  return (
    <section>
      <div className="stats">
        <div>
          <span className="label">WPM</span>
          <strong>{Math.round(stats.wpm)}</strong>
        </div>
        <div>
          <span className="label">Accuracy</span>
          <strong>{stats.accuracy.toFixed(1)}%</strong>
        </div>
        <div>
          <span className="label">Progress</span>
          <strong>{Math.round(stats.progress * 100)}%</strong>
        </div>
      </div>

      <div className="text-box">
        {started ? (
          state.text.split('').map((char, i) => {
            let cls = 'pending'
            if (i < state.position) cls = 'correct'
            else if (i === state.position) cls = state.hasError ? 'wrong' : 'current'
            return (
              <span key={i} className={cls}>
                {char}
              </span>
            )
          })
        ) : (
          <span className="pending">
            {countdown !== null ? countdown : 'Press Start race when you are ready.'}
          </span>
        )}
      </div>

      {finished && (
        <p className="result">
          Finished! {Math.round(stats.wpm)} WPM at {stats.accuracy.toFixed(1)}%
          accuracy.
        </p>
      )}

      <button type="button" onClick={handleStart} disabled={countdown !== null}>
        {finished ? 'Race again' : started ? 'Restart' : 'Start race'}
      </button>
    </section>
  )
}
