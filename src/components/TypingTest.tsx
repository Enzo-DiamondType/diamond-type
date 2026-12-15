import { useCallback, useEffect, useRef, useState } from 'react'
import {
  IDLE_LIMIT_MS,
  applyKey,
  checkIdle,
  createState,
  getStats,
  startRace,
} from '../engine/typingEngine'
import { choosePassage, type Passage } from '../engine/passages'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/useAuth'
import { CAR_CATALOG } from '../data/carCatalog'
import RaceResults, { type ResultRow } from './RaceResults'
import RaceDashboard from './RaceDashboard'
import DisqualifiedNotice from './DisqualifiedNotice'
import TypingText from './TypingText'
import { getFunctionErrorMessage } from '../lib/functionError'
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
  carSrc?: string
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'failed'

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
      400,
      Math.max(1, targetWpm * multipliers[index] * variation),
    )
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
          src={racer.carSrc || CAR_SRC}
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
  const { refreshPlayerData: refreshData, playerData } = useAuth()
  const equippedCar = playerData?.cars.find((car) => car.is_equipped)
  const equippedCarSrc =
    equippedCar?.catalog_image_url ||
    CAR_CATALOG[equippedCar?.car_id ?? '']?.image ||
    CAR_SRC
  const [averageWpm, setAverageWpm] = useState(() => Number(playerData?.stats.average_wpm ?? 45))
  const [matchmakingWpm, setMatchmakingWpm] = useState(() => Number(playerData?.stats.average_wpm ?? 45))
  const [speedZone, setSpeedZone] = useState<string | null>(null)
  const [passage, setPassage] = useState<Passage>(() => choosePassage(Number(playerData?.stats.average_wpm ?? 45)))
  const [bots, setBots] = useState(() =>
    createBots(Number(playerData?.stats.average_wpm ?? 45), passage.text.length),
  )
  const [state, setState] = useState(() => createState(passage.text))
  const [now, setNow] = useState(0)
  const [countdown, setCountdown] = useState<number | null>(3)
  const [showGo, setShowGo] = useState(false)
  const [resultsHidden, setResultsHidden] = useState(false)
  const [round, setRound] = useState(0)
  const [raceId, setRaceId] = useState<string | null>(null)
  const [raceStartError, setRaceStartError] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [coinsEarned, setCoinsEarned] = useState<number | null>(null)
  const [savedWpm, setSavedWpm] = useState<number | null>(null)
  const [savedAccuracy, setSavedAccuracy] = useState<number | null>(null)
  const startedRoundRef = useRef<number | null>(null)
  const recordedRoundRef = useRef<number | null>(null)
  const submitInFlightRef = useRef(false)
  const accountAverageWpm = Number(playerData?.stats.average_wpm ?? 0)
  const currentAverageWpm = accountAverageWpm > 0 ? accountAverageWpm : averageWpm
  const currentAverageWpmRef = useRef(currentAverageWpm)

  useEffect(() => {
    currentAverageWpmRef.current = currentAverageWpm
  }, [currentAverageWpm])

  const newRace = useCallback(() => {
    const nextAverage = currentAverageWpm
    const nextPassage = choosePassage(nextAverage)

    setAverageWpm(nextAverage)
    setMatchmakingWpm(nextAverage)
    setSpeedZone(null)
    setPassage(nextPassage)
    setBots(createBots(nextAverage, nextPassage.text.length))
    setState(createState(nextPassage.text))
    setNow(0)
    setShowGo(false)
    setResultsHidden(false)
    setCountdown(3)
    setRaceId(null)
    setRaceStartError(null)
    setSaveStatus('idle')
    setSaveError(null)
    setCoinsEarned(null)
    setSavedWpm(null)
    setSavedAccuracy(null)
    submitInFlightRef.current = false
    setRound((current) => current + 1)
  }, [currentAverageWpm])

  // Keyboard input is accepted only during an active server-started race.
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

  // The server chooses and records the passage when the countdown finishes.
  useEffect(() => {
    let cancelled = false
    const timers = [
      window.setTimeout(() => setCountdown(2), 1000),
      window.setTimeout(() => setCountdown(1), 2000),
      window.setTimeout(() => {
        if (startedRoundRef.current === round) return
        startedRoundRef.current = round

        void (async () => {
          if (!supabase) {
            if (!cancelled) setCountdown(null)
            setRaceStartError('The race service is unavailable. Please refresh and try again.')
            return
          }

          const { data, error } = await supabase.functions.invoke('start-race', {
            body: {},
          })

          if (cancelled) return
          if (error || !data?.race_id || !data?.text || !data?.passage_id) {
            setCountdown(null)
            const message = error
              ? await getFunctionErrorMessage(error, 'Could not start your race. Please try again.')
              : (typeof data?.error === 'string' ? data.error : 'Could not start your race. Please try again.')
            setRaceStartError(message)
            return
          }

          const serverPassage: Passage = {
            id: data.passage_id,
            category: 'Everyday',
            difficulty: 'Intermediate',
            text: data.text,
          }
          const serverAverage = Number(data.average_wpm ?? currentAverageWpmRef.current)
          const matchmakingWpm = Number(data.matchmaking_wpm ?? serverAverage)
          const nextBots = createBots(matchmakingWpm, serverPassage.text.length)
          const time = performance.now()

          setAverageWpm(serverAverage)
          setMatchmakingWpm(matchmakingWpm)
          setSpeedZone(typeof data.speed_zone === 'string' ? data.speed_zone : null)
          setPassage(serverPassage)
          setBots(nextBots)
          setState(startRace(createState(serverPassage.text), time))
          setRaceId(data.race_id)
          setRaceStartError(null)
          setCountdown(null)
          setNow(time)
          setShowGo(true)
        })()
      }, 3000),
      window.setTimeout(() => setShowGo(false), 3700),
    ]

    return () => {
      cancelled = true
      timers.forEach((timer) => window.clearTimeout(timer))
    }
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

  const saveFinishedRace = useCallback(async (id: string, totalKeystrokes: number) => {
    if (!supabase || submitInFlightRef.current) return
    submitInFlightRef.current = true
    setSaveStatus('saving')
    setSaveError(null)

    try {
      const { data, error } = await supabase.functions.invoke('submit-race', {
        body: { race_id: id, total_keystrokes: totalKeystrokes },
      })

      if (error || !data || typeof data.coins_awarded !== 'number') {
        const message = error
          ? await getFunctionErrorMessage(error, 'Your race could not be saved.')
          : (typeof data?.error === 'string' ? data.error : 'Your race could not be saved.')
        throw new Error(message)
      }

      setCoinsEarned(data.coins_awarded)
      setSavedWpm(typeof data.wpm === 'number' ? data.wpm : null)
      setSavedAccuracy(typeof data.accuracy === 'number' ? data.accuracy : null)
      setSaveStatus('saved')
      await refreshData()
    } catch (cause) {
      setSaveStatus('failed')
      setSaveError(cause instanceof Error ? cause.message : 'Your race could not be saved.')
      submitInFlightRef.current = false
    }
  }, [refreshData])

  useEffect(() => {
    if (!finished || !raceId || recordedRoundRef.current === round) return

    recordedRoundRef.current = round
    void saveFinishedRace(raceId, state.totalKeystrokes)
  }, [finished, raceId, round, state, now, saveFinishedRace])

  const retrySave = useCallback(() => {
    if (!raceId || saveStatus === 'saving' || saveStatus === 'saved') return
    void saveFinishedRace(raceId, state.totalKeystrokes)
  }, [raceId, saveStatus, saveFinishedRace, state.totalKeystrokes])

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
      if (disqualified || saveStatus === 'saved') newRace()
      else if (saveStatus === 'failed') retrySave()
    }

    window.addEventListener('keydown', onEnter)
    return () => window.removeEventListener('keydown', onEnter)
  }, [over, disqualified, saveStatus, newRace, retrySave])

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
    { name: 'You', progress: stats.progress, isYou: true, carSrc: equippedCarSrc },
    ...bots.map((bot) => ({
      name: bot.name,
      progress: botProgress(bot, elapsed),
      isYou: false,
      filter: bot.tint,
    })),
  ]

  const errors = state.totalKeystrokes - state.correctKeystrokes
  const rows: ResultRow[] =
    finished && playerFinishMs !== null
      ? [
          {
            name: 'You',
            isYou: true,
            isBot: false,
            wpm: savedWpm ?? stats.wpm,
            accuracy: savedAccuracy ?? stats.accuracy,
            timeMs: playerFinishMs,
            errors,
            carSrc: equippedCarSrc,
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
          {raceStartError && (
            <div className="countdown race-error" role="alert">
              {raceStartError}
              <button type="button" onClick={newRace}>Try again</button>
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
                  ? 'You were disqualified. This race was not counted.'
                  : saveStatus === 'saved'
                    ? 'Race saved! Your coins and stats have been updated.'
                    : saveStatus === 'failed'
                      ? `Your race was not saved: ${saveError ?? 'Please retry.'}`
                      : 'Race complete. Saving your result...'}
              </p>
              {finished && saveStatus === 'failed' && (
                <div className="dash-actions">
                  <button type="button" onClick={retrySave}>Retry save</button>
                </div>
              )}
              {finished && saveStatus === 'saved' && (
                <div className="dash-actions">
                  <button type="button" onClick={() => setResultsHidden(false)}>
                    Show results
                  </button>
                  <button type="button" onClick={newRace}>
                    Race again <span className="key-hint">Enter</span>
                  </button>
                </div>
              )}
              {disqualified && (
                <div className="dash-actions">
                  <button type="button" onClick={newRace}>Race again</button>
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
              carSrc={equippedCarSrc}
              coinsEarned={coinsEarned}
              saveStatus={saveStatus}
              saveError={saveError}
              onRetrySave={retrySave}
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
        Target race: about 25 seconds · Speed zone: {speedZone ?? 'Calculating…'} ·
        Rolling average: {Math.round(averageWpm || currentAverageWpm)} WPM · Matchmaking speed: {Math.round(matchmakingWpm)} WPM
      </p>
    </section>
  )
}
