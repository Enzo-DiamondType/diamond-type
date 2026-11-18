import { useEffect, useState, type MouseEvent } from 'react'
import { applyKey, createState, getStats } from '../engine/typingEngine'

const SAMPLE_TEXT =
  'Diamond Type is built one race at a time. Stay calm, keep your eyes on the words, and let your fingers find their rhythm. Every clean word brings you closer to the finish line.'

export default function TypingTest() {
  const [state, setState] = useState(() => createState(SAMPLE_TEXT))
  const [now, setNow] = useState(0)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key.length === 1 || e.key === 'Backspace') e.preventDefault()
      const time = performance.now()
      setState((prev) => applyKey(prev, e.key, time))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const running = state.startTime !== null && state.endTime === null
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setNow(performance.now()), 100)
    return () => window.clearInterval(id)
  }, [running])

  function handleRestart(e: MouseEvent<HTMLButtonElement>) {
    e.currentTarget.blur()
    setState(createState(SAMPLE_TEXT))
  }

  const stats = getStats(state, now)
  const finished = state.endTime !== null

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
        {state.text.split('').map((char, i) => {
          let cls = 'pending'
          if (i < state.correctCount) cls = 'correct'
          else if (i < state.typed.length) cls = 'wrong'
          else if (i === state.typed.length) cls = 'current'
          return (
            <span key={i} className={cls}>
              {char}
            </span>
          )
        })}
      </div>

      {finished && (
        <p className="result">
          Finished! {Math.round(stats.wpm)} WPM at {stats.accuracy.toFixed(1)}%
          accuracy.
        </p>
      )}

      <button type="button" onClick={handleRestart}>
        Restart
      </button>
    </section>
  )
}
