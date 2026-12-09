import { useAuth } from '../auth/AuthContext'
import './Garage.css'

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(Number(value) || 0)
}

export default function Garage() {
  const {
    username,
    playerData,
    playerDataLoading,
    playerDataError,
    refreshPlayerData,
  } = useAuth()

  if (playerDataLoading && !playerData) {
    return <main className="garage-page"><p className="garage-status">Loading your garage…</p></main>
  }

  if (playerDataError || !playerData) {
    return (
      <main className="garage-page">
        <section className="garage-panel garage-error">
          <h1>We couldn't load your garage</h1>
          <p>{playerDataError || 'Your saved player data is not available yet.'}</p>
          <button type="button" onClick={() => { void refreshPlayerData() }}>Try again</button>
        </section>
      </main>
    )
  }

  const equippedCar = playerData.cars.find((car) => car.is_equipped)
  const equippedName = equippedCar?.car_id === 'starter'
    ? 'Starter'
    : equippedCar?.car_id || 'No car equipped'

  return (
    <main className="garage-page">
      <header className="garage-heading">
        <div>
          <p className="garage-eyebrow">YOUR COLLECTION</p>
          <h1>{username || 'Racer'}'s Garage</h1>
          <p className="garage-subtitle">Your progress is connected to your Diamond Type account.</p>
        </div>
        <div className="garage-level">
          <span>LEVEL</span>
          <strong>{formatNumber(playerData.progression.level)}</strong>
          <small>{formatNumber(playerData.progression.xp)} XP</small>
        </div>
      </header>

      <section className="garage-wallet" aria-label="Wallet">
        <article className="garage-balance">
          <span className="balance-icon coin-icon">◈</span>
          <div><span>Coins</span><strong>{formatNumber(playerData.wallet.coins)}</strong></div>
        </article>
        <article className="garage-balance">
          <span className="balance-icon gem-icon">◆</span>
          <div><span>Gems</span><strong>{formatNumber(playerData.wallet.gems)}</strong></div>
        </article>
      </section>

      <section className="garage-panel">
        <div className="garage-section-heading">
          <div><p className="garage-eyebrow">CURRENT VEHICLE</p><h2>Equipped car</h2></div>
          <span className="garage-count">{playerData.cars.length} owned</span>
        </div>
        <div className="garage-featured-car">
          {equippedCar?.car_id === 'starter' ? (
            <img src="/cars/starter.png" alt="Starter car" />
          ) : (
            <div className="garage-car-placeholder">◆</div>
          )}
          <div><strong>{equippedName}</strong><span>Cosmetic vehicle · No performance advantage</span></div>
        </div>
      </section>

      <section className="garage-stats">
        <article className="garage-stat"><span>Races</span><strong>{formatNumber(playerData.stats.races_completed)}</strong></article>
        <article className="garage-stat"><span>Wins</span><strong>{formatNumber(playerData.stats.wins)}</strong></article>
        <article className="garage-stat"><span>Best WPM</span><strong>{Number(playerData.stats.best_wpm).toFixed(0)}</strong></article>
      </section>

      <section className="garage-panel garage-inventory">
        <div className="garage-section-heading">
          <div><p className="garage-eyebrow">YOUR COLLECTION</p><h2>Owned cars</h2></div>
          <span className="garage-count">{playerData.cars.length} vehicles</span>
        </div>
        <div className="garage-car-grid">
          {playerData.cars.map((car) => (
            <article className={car.is_equipped ? 'garage-car-card equipped' : 'garage-car-card'} key={car.id}>
              {car.car_id === 'starter'
                ? <img src="/cars/starter.png" alt="" />
                : <div className="garage-car-placeholder">◆</div>}
              <strong>{car.car_id === 'starter' ? 'Starter' : car.car_id}</strong>
              <span>{car.is_equipped ? 'Equipped' : 'Owned'}</span>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
