import './RaceResults.css'

export type ResultRow = {
  name: string
  isYou: boolean
  isBot: boolean
  wpm: number
  accuracy: number | null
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

function formatTime(timeMs: number): string {
  return `${(timeMs / 1000).toFixed(2)}s`
}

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
  const winnerMs = sorted[0]?.timeMs ?? 0
  const yourPlace = sorted.findIndex((row) => row.isYou)
  const yourPlaceLabel =
    yourPlace >= 0 ? (PLACES[yourPlace] ?? `${yourPlace + 1}th`) : '—'

  return (
    <div className="results">
      <header className="results-header">
        <h2>Race results</h2>
        <div className="results-header-right">
          <span className="results-place">{yourPlaceLabel}</span>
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

      {sorted.length === 0 ? (
        <p className="results-empty">No race results are available.</p>
      ) : (
        <>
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
            {sorted.map((row, index) => (
              <li
                key={row.name}
                className={`result-row${row.isYou ? ' you' : ''}${index === 0 ? ' winner' : ''}`}
              >
                <span className="result-place">
                  {PLACES[index] ?? `${index + 1}`}
                </span>
                <img
                  className="result-car"
                  src={carSrc}
                  alt=""
                  draggable={false}
                  style={{ filter: row.filter }}
                />
                <span className="result-name">
                  {row.name}
                  {row.isBot && <span className="bot-tag">CPU</span>}
                </span>
                <span className="num">{Math.round(row.wpm)}</span>
                <span className="num">
                  {row.accuracy === null
                    ? '—'
                    : `${row.accuracy.toFixed(1)}%`}
                </span>
                <span className="num">{formatTime(row.timeMs)}</span>
                <span className="num gap">
                  {index === 0
                    ? 'Winner'
                    : `+${((row.timeMs - winnerMs) / 1000).toFixed(2)}s`}
                </span>
                <span className="num">
                  {row.errors === null ? '—' : row.errors}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}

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
