type Props = {
  idleSeconds: number
  onRaceAgain: () => void
}

export default function DisqualifiedNotice({ idleSeconds, onRaceAgain }: Props) {
  return (
    <div className="dq-panel" role="alertdialog" aria-labelledby="dq-title">
      <h2 id="dq-title">Disqualified</h2>
      <p>
        You went {idleSeconds} seconds without typing, so you earn nothing for
        this race.
      </p>
      <div className="results-actions">
        <button type="button" className="secondary" disabled title="Coming soon">
          Garage
        </button>
        <button type="button" onClick={onRaceAgain}>
          Race again <span className="key-hint">Enter</span>
        </button>
      </div>
    </div>
  )
}
