import { useCallback, useEffect, useRef, useState } from 'react'
import {
  IDLE_LIMIT_MS,
  applyKey,
  checkIdle,
  createState,
  getStats,
  startRace,
} from '../engine/typingEngine'
import { choosePassage } from '../engine/passages'
import { getAverageWpm, recordCompletedRace } from '../engine/raceHistory'
import RaceResults, { type ResultRow } from './RaceResults'
import RaceDashboard from './RaceDashboard'
import DisqualifiedNotice from './DisqualifiedNotice'
import TypingText from './TypingText'
import './RaceStage.css'

const CAR_SRC = '/cars/starter.png'
const CAR_WIDTH = 110
const FINISH_WIDTH = 14
const PLACES = ['1st', '2nd', '3rd', '4th', '5th']

type Bot = {
  name: string
  wpm: number
  accuracy: number
  finishMs: number
  tint: string
}

type Racer = {
  name: string
  progress: number
  isYou: boolean
  filter?: string
}

const BOT_NAMES = ['Nova', 'Ember', 'Mint', 'Violet']
const BOT_TINTS = [
  'sepia(1) saturate(5) hue-rotate(170deg)',
  'sepia(1) saturate(5) hue-rotate(-20deg)',
  'sepia(1) saturate(5) hue-rotate(80deg)',
  'sepia(1) saturate(5) hue-rotate(230deg)',
]

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

function createBots(targetWpm: number, textLength: number): Bot[] {
  const multipliers = [0.76, 0.91, 1.07, 1.22]

  return BOT_NAMES.map((name, index) => {
    const variation = randomBetween(0.94, 1.06)
    const wpm = Math.min(
      180,
      Math.max(15, targetWpm * multipliers[index] * variation),
    )
    // Bot accuracy slightly affects its effective completion speed.
    const accuracy = randomBetween(94, 99.5)
    const effectiveWpm = wpm * (accuracy / 100)
    const finishMs = (textLength / 5 / effectiveWpm) * 60_000

    return {
      name: `Bot ${name}`,
      wpm,
      accuracy,
      finishMs,
      tint: BOT_TINTS[index],
    }
  })
}

function botProgress(bot: Bot, elapsedMs: number): number {
  return Math.min(1, Math.max(0, elapsedMs / bot.finishMs))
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
          draggable={false}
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
  const [averageWpm, setAverageWpm] = useState(() => getAverageWpm())
  const [passage, setPassage] = useState(() => choosePassage(getAverageWpm()))
  const [bots, setBots] = useState(() =>
    createBots(getAverageWpm(), passage.text.length),
  )
  const [state, setState] = useState(() => createState(passage.text))
  const [now, setNow] = useState(0)
  const [countdown, setCountdown] = useState<number | null>(3)
  const [showGo, setShowGo] = useState(false)
  const [resultsHidden, setResultsHidden] = useState(false)
  const [round, setRound] = useState(0)
  const recordedRoundRef = useRef<number | null>(null)

  const newRace = useCallback(() => {
    const nextAverage = getAverageWpm()
    const nextPassage = choosePassage(nextAverage)
    const nextBots = createBots(nextAverage, nextPassage.text.length)

    setAverageWpm(nextAverage)
    setPassage(nextPassage)
    setBots(nextBots)
    setState(createState(nextPassage.text))
    setNow(0)
    setShowGo(false)
    setResultsHidden(false)
    setCountdown(3)
    setRound((current) => current + 1)
  }, [])

  // Keyboard input is accepted only during an active race.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return

      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName))
      ) {
        return
      }

      if (event.key.length !== 1) return
      if (state.startTime === null || state.endTime !== null) return

      event.preventDefault()
      const time = performance.now()
      setState((previous) => applyKey(previous, event.key, time))
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [state.startTime, state.endTime])

  // Each race gets one clean countdown. Timers are always cleaned up on restart.
  useEffect(() => {
    setCountdown(3)
    setShowGo(false)

    const timers = [
      window.setTimeout(() => setCountdown(2), 1000),
      window.setTimeout(() => setCountdown(1), 2000),
      window.setTimeout(() => {
        const time = performance.now()
        setCountdown(null)
        setState((previous) => startRace(previous, time))
        setNow(time)
        setShowGo(true)
      }, 3000),
      window.setTimeout(() => setShowGo(false), 3700),
    ]

    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [round])

  const started = state.startTime !== null
  const over = state.endTime !== null
  const disqualified = state.disqualified
  const finished = over && !disqualified
  const startTime = state.startTime ?? 0
  const elapsed = started ? Math.max(0, now - startTime) : 0

  useEffect(() => {
    if (!started || over) return

    const timer = window.setInterval(() => {
      const time = performance.now()
      setNow(time)
      setState((previous) => checkIdle(previous, time))
    }, 100)

    return () => window.clearInterval(timer)
  }, [started, over])

  useEffect(() => {
    if (!finished || recordedRoundRef.current === round) return

    recordedRoundRef.current = round
    const completedStats = getStats(state, now)
    recordCompletedRace(completedStats.wpm)
    setAverageWpm(getAverageWpm())
  }, [finished, round, state, now])

  useEffect(() => {
    if (!over) return

    function onEnter(event: KeyboardEvent) {
      if (event.key !== 'Enter' || event.repeat) return
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName))
      ) {
        return
      }
      event.preventDefault()
      newRace()
    }

    window.addEventListener('keydown', onEnter)
    return () => window.removeEventListener('keydown', onEnter)
  }, [over, newRace])

  const stats = getStats(state, now)
  const playerFinishMs =
    finished && state.startTime !== null && state.endTime !== null
      ? state.endTime - state.startTime
      : null

  const botsAhead =
    playerFinishMs !== null
      ? bots.filter((bot) => bot.finishMs < playerFinishMs).length
      : bots.filter((bot) => botProgress(bot, elapsed) > stats.progress).length

  const positionLabel = disqualified
    ? 'DQ'
    : started
      ? PLACES[Math.min(4, botsAhead)]
      : '-'

  const racers: Racer[] = [
    { name: 'You', progress: stats.progress, isYou: true },
    ...bots.map((bot) => ({
      name: bot.name,
      progress: botProgress(bot, elapsed),
      isYou: false,
      filter: bot.tint,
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
          ...bots.map((bot) => ({
            name: bot.name,
            isYou: false,
            isBot: true,
            wpm: bot.wpm,
            accuracy: bot.accuracy,
            timeMs: bot.finishMs,
            errors: null,
            filter: bot.tint,
          })),
        ]
      : []

  const overlay = countdown !== null ? countdown : showGo ? 'GO!' : null

  return (
    <section className="race-page">
      <div className="race-stage">
        <div className="track" aria-label="Race track">
          {racers.map((racer) => (
            <Lane key={racer.name} racer={racer} />
          ))}
          {overlay !== null && (
            <div className="countdown" aria-live="assertive">
              {overlay}
            </div>
          )}
        </div>

        <RaceDashboard
          wpm={stats.wpm}
          accuracy={stats.accuracy}
          position={positionLabel}
          progress={stats.progress}
        >
          {over ? (
            <div className="dash-message">
              <p>
                {disqualified
                  ? 'You were disqualified.'
                  : 'Race complete.'}{' '}
                Press Enter to race again.
              </p>
              {finished && resultsHidden && (
                <div className="dash-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setResultsHidden(false)}
                  >
                    Show results
                  </button>
                  <button type="button" onClick={newRace}>
                    Race again <span className="key-hint">Enter</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <TypingText
              text={state.text}
              position={state.position}
              hasError={state.hasError}
              started={started}
            />
          )}
        </RaceDashboard>

        {finished && !resultsHidden && (
          <div className="results-overlay">
            <RaceResults
              rows={rows}
              carSrc={CAR_SRC}
              points={points}
              onRaceAgain={newRace}
              onMinimize={() => setResultsHidden(true)}
            />
          </div>
        )}

        {disqualified && (
          <div className="results-overlay">
            <DisqualifiedNotice
              idleSeconds={IDLE_LIMIT_MS / 1000}
              onRaceAgain={newRace}
            />
          </div>
        )}
      </div>

      <p className="race-hint">
        Practice target: about 30 seconds per race · Bot difficulty uses your
        recent average of {Math.round(averageWpm)} WPM
      </p>
    </section>
  )
}
