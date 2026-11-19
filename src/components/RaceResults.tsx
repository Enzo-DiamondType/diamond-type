import './RaceResults.css'

export type ResultRow = {
  name: string
  isYou: boolean
  isBot: boolean
  wpm: number
  accuracy: number | null // null means not tracked (bots)
  timeMs: number
  errors: number | null
  filter?: string
}

type Props = {
  rows: ResultRow[]
  carSrc: string
  points: number
  onRaceAgain: () => void
  onMinimize: () => void
}

const PLACES = ['1st', '2nd', '3rd', '4th', '5th']

export default function RaceResults({
  rows,
  carSrc,
  points,
  onRaceAgain,
  onMinimize,
}: Props) {
  const sorted = [...rows].sort(
    (a, b) => a.timeMs - b.timeMs || Number(b.isYou) - Number(a.isYou),
  )
  const winnerMs = sorted[0].timeMs
  const yourPlace = sorted.findIndex((r) => r.isYou)

  return (
    <div className="results">
      <header className="results-header">
        <h2>Race results</h2>
        <div className="results-header-right">
          <span className="results-place">{PLACES[yourPlace]}</span>
          <button
            type="button"
            className="minimize-btn"
            onClick={onMinimize}
            aria-label="Minimize results"
            title="See the track"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path
                d="M2 7h10"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </header>

      <div className="results-cols">
        <span>#</span>
        <span />
        <span>Racer</span>
        <span className="num">WPM</span>
        <span className="num">Accuracy</span>
        <span className="num">Time</span>
        <span className="num">Gap</span>
        <span className="num">Errors</span>
      </div>

      <ol className="results-list">
        {sorted.map((r, i) => (
          <li
            key={r.name}
            className={`result-row${r.isYou ? ' you' : ''}${i === 0 ? ' winner' : ''}`}
          >
            <span className="result-place">{PLACES[i]}</span>
            <img
              className="result-car"
              src={carSrc}
              alt=""
              style={{ filter: r.filter }}
            />
            <span className="result-name">
              {r.name}
              {r.isBot && <span className="bot-tag">Bot</span>}
            </span>
            <span className="num">{Math.round(r.wpm)}</span>
            <span className="num">
              {r.accuracy === null ? 'N/A' : `${r.accuracy.toFixed(1)}%`}
            </span>
            <span className="num">{(r.timeMs / 1000).toFixed(2)}s</span>
            <span className="num gap">
              {i === 0 ? 'Winner' : `+${((r.timeMs - winnerMs) / 1000).toFixed(2)}`}
            </span>
            <span className="num">{r.errors === null ? 'N/A' : r.errors}</span>
          </li>
        ))}
      </ol>

      <footer className="results-footer">
        <div className="points">
          <span className="points-label">Points earned</span>
          <strong className="points-value">{points}</strong>
        </div>
        <div className="results-actions">
          <button type="button" className="secondary" disabled title="Coming soon">
            Garage
          </button>
          <button type="button" onClick={onRaceAgain}>
            Race again <span className="key-hint">Enter</span>
          </button>
        </div>
      </footer>
    </div>
  )
}
