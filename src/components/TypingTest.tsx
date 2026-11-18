import { useEffect, useState, type MouseEvent } from 'react'
import {
  applyKey,
  createState,
  getStats,
  startRace,
} from '../engine/typingEngine'
import RaceResults, { type ResultRow } from './RaceResults'
import './RaceStage.css'

const SAMPLE_TEXT =
  'Diamond Type is built one race at a time. Stay calm, keep your eyes on the words, and let your fingers find their rhythm. Every clean word brings you closer to the finish line.'

const CAR_SRC = '/cars/starter.png'
const CAR_WIDTH = 110
const FINISH_WIDTH = 14

// Placeholder bots. Change the wpm numbers to make them faster or slower.
// Later, bot speeds will be based on the player's own average WPM.
const BOTS = [
  { name: 'Bot Nova', wpm: 35, tint: 'sepia(1) saturate(5) hue-rotate(170deg)' },
  { name: 'Bot Ember', wpm: 50, tint: 'sepia(1) saturate(5) hue-rotate(-20deg)' },
  { name: 'Bot Mint', wpm: 65, tint: 'sepia(1) saturate(5) hue-rotate(80deg)' },
  { name: 'Bot Violet', wpm: 80, tint: 'sepia(1) saturate(5) hue-rotate(230deg)' },
]

const PLACES = ['1st', '2nd', '3rd', '4th', '5th']

function botProgress(wpm: number, elapsedMs: number) {
  return Math.min(1, ((elapsedMs / 60000) * wpm * 5) / SAMPLE_TEXT.length)
}

function botFinishMs(wpm: number) {
  return (SAMPLE_TEXT.length / 5 / wpm) * 60000
}

const SLOWEST_BOT_MS = Math.max(...BOTS.map((b) => botFinishMs(b.wpm)))

type Racer = {
  name: string
  progress: number
  isYou: boolean
  filter?: string
}

function Lane({ racer }: { racer: Racer }) {
  return (
    <div className={racer.isYou ? 'lane you' : 'lane'}>
      <div className="lane-name">{racer.name}</div>
      <div className="lane-road">
        <div className="finish-line" />
        <img
          className="car"
          src={CAR_SRC}
          alt=""
          style={{
            width: CAR_WIDTH,
            left: `calc(${racer.progress} * (100% - ${CAR_WIDTH + FINISH_WIDTH}px))`,
            filter: racer.filter,
          }}
        />
      </div>
    </div>
  )
}

export default function TypingTest() {
  const [state, setState] = useState(() => createState(SAMPLE_TEXT))
  const [now, setNow] = useState(0)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [showGo, setShowGo] = useState(false)
  const [resultsHidden, setResultsHidden] = useState(false)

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
  const startTime = state.startTime ?? 0
  const active = started && !(finished && now - startTime >= SLOWEST_BOT_MS)

  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setNow(performance.now()), 100)
    return () => window.clearInterval(id)
  }, [active])

  function handleStart(e: MouseEvent<HTMLButtonElement>) {
    e.currentTarget.blur()
    setState(createState(SAMPLE_TEXT))
    setNow(0)
    setShowGo(false)
    setResultsHidden(false)
    setCountdown(3)
    window.setTimeout(() => setCountdown(2), 1000)
    window.setTimeout(() => setCountdown(1), 2000)
    window.setTimeout(() => {
      setCountdown(null)
      setState((prev) => startRace(prev, performance.now()))
      setShowGo(true)
      window.setTimeout(() => setShowGo(false), 700)
    }, 3000)
  }

  const stats = getStats(state, now)
  const elapsed = started ? Math.max(0, now - startTime) : 0

  const playerFinishMs =
    state.endTime !== null && state.startTime !== null
      ? state.endTime - state.startTime
      : null
  const botsAhead =
    playerFinishMs !== null
      ? BOTS.filter((b) => botFinishMs(b.wpm) < playerFinishMs).length
      : BOTS.filter((b) => botProgress(b.wpm, elapsed) > stats.progress).length
  const place = PLACES[botsAhead]

  const racers: Racer[] = [
    { name: 'You', progress: stats.progress, isYou: true },
    ...BOTS.map((b) => ({
      name: b.name,
      progress: botProgress(b.wpm, elapsed),
      isYou: false,
      filter: b.tint,
    })),
  ]

  const errors = state.totalKeystrokes - state.correctKeystrokes
  const points = Math.round((100 + stats.wpm / 2) * (stats.accuracy / 100))
  const rows: ResultRow[] =
    finished && playerFinishMs !== null
      ? [
          {
            name: 'You',
            isYou: true,
            isBot: false,
            wpm: stats.wpm,
            accuracy: stats.accuracy,
            timeMs: playerFinishMs,
            errors,
          },
          ...BOTS.map((b) => ({
            name: b.name,
            isYou: false,
            isBot: true,
            wpm: b.wpm,
            accuracy: null,
            timeMs: botFinishMs(b.wpm),
            errors: null,
            filter: b.tint,
          })),
        ]
      : []

  const overlay = countdown !== null ? countdown : showGo ? 'GO!' : null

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
        <div>
          <span className="label">Position</span>
          <strong>{started ? place : '-'}</strong>
        </div>
      </div>

      <div className="race-stage">
        <div className="track">
          {racers.map((r) => (
            <Lane key={r.name} racer={r} />
          ))}
          {overlay !== null && <div className="countdown">{overlay}</div>}
        </div>

        {finished && !resultsHidden && (
          <div className="results-overlay">
            <RaceResults
              rows={rows}
              carSrc={CAR_SRC}
              points={points}
              onRaceAgain={handleStart}
              onMinimize={() => setResultsHidden(true)}
            />
          </div>
        )}
      </div>

      {finished ? (
        resultsHidden && (
          <div className="after-race">
            <button
              type="button"
              className="secondary"
              onClick={() => setResultsHidden(false)}
            >
              Show results
            </button>
            <button type="button" onClick={handleStart}>
              Race again
            </button>
          </div>
        )
      ) : (
        <>
          <div className="text-box">
            {started ? (
              state.text.split('').map((char, i) => {
                let cls = 'pending'
                if (i < state.position) cls = 'correct'
                else if (i === state.position)
                  cls = state.hasError ? 'wrong' : 'current'
                return (
                  <span key={i} className={cls}>
                    {char}
                  </span>
                )
              })
            ) : (
              <span className="pending">
                {countdown !== null
                  ? 'Get ready...'
                  : 'Press Start race when you are ready.'}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleStart}
            disabled={countdown !== null}
          >
            {started ? 'Restart' : 'Start race'}
          </button>
        </>
      )}
    </section>
  )
}
