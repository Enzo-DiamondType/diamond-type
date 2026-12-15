import { useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getFunctionErrorMessage } from '../lib/functionError'
import { useAuth, type PlayerCar } from '../auth/useAuth'
import { CAR_CATALOG, RARITY_ORDER, type CarInfo } from '../data/carCatalog'
import './Garage.css'


function formatNumber(value: number) {
  return new Intl.NumberFormat().format(Number(value) || 0)
}

function getCarInfo(car: PlayerCar): CarInfo {
  const known = CAR_CATALOG[car.car_id]
  if (known) {
    return {
      ...known,
      pack: car.catalog_pack_name || (car.acquisition_source === 'shop' ? 'Shop' : known.pack),
      name: car.catalog_name || known.name,
      rarity: car.catalog_rarity || known.rarity,
      image: car.catalog_image_url || known.image,
    }
  }
  const fallbackPack = car.acquisition_source === 'starter' || !car.acquisition_source
    ? 'Miscellaneous'
    : car.acquisition_source === 'test_pack'
      ? 'Test Pack'
      : car.acquisition_source.replace(/[-_]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())
  const pack = car.catalog_pack_name || fallbackPack
  const name = car.catalog_name || car.car_id.replace(/[-_]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())
  return {
    name,
    rarity: car.catalog_rarity || 'Unassigned',
    pack,
    image: car.catalog_image_url,
  }
}

function sortCars(cars: PlayerCar[]) {
  return [...cars].sort((a, b) => {
    const rarityA = RARITY_ORDER.indexOf(getCarInfo(a).rarity)
    const rarityB = RARITY_ORDER.indexOf(getCarInfo(b).rarity)
    const rankA = rarityA < 0 ? RARITY_ORDER.length : rarityA
    const rankB = rarityB < 0 ? RARITY_ORDER.length : rarityB
    return rankA - rankB || getCarInfo(a).name.localeCompare(getCarInfo(b).name)
  })
}

export default function Garage() {
  const {
    username,
    displayName,
    playerData,
    playerDataLoading,
    playerDataError,
    refreshPlayerData,
  } = useAuth()
  const [equippingId, setEquippingId] = useState<string | null>(null)
  const [equipError, setEquipError] = useState('')
  const [sellingId, setSellingId] = useState<string | null>(null)
  const [saleError, setSaleError] = useState('')
  const [saleNotice, setSaleNotice] = useState('')
  const saleRequestIds = useRef(new Map<string, string>())

  const groups = useMemo(() => {
    if (!playerData) return []
    const grouped = new Map<string, PlayerCar[]>()
    for (const car of playerData.cars) {
      const pack = getCarInfo(car).pack
      const current = grouped.get(pack) || []
      current.push(car)
      grouped.set(pack, current)
    }
    const entries = [...grouped.entries()]
    entries.sort(([a], [b]) => a === 'Miscellaneous' ? 1 : b === 'Miscellaneous' ? -1 : a.localeCompare(b))
    return entries.map(([name, cars]) => ({ name, cars: sortCars(cars) }))
  }, [playerData])

  async function equipCar(car: PlayerCar) {
    if (car.is_equipped || !supabase) return
    setEquippingId(car.id)
    setEquipError('')
    setSaleError('')
    setSaleNotice('')
    try {
      const { error } = await supabase.rpc('equip_player_car', { p_car_instance_id: car.id })
      if (error) throw error
      await refreshPlayerData()
    } catch (error) {
      setEquipError(error instanceof Error ? error.message : 'Could not equip that vehicle.')
    } finally {
      setEquippingId(null)
    }
  }

  async function sellDuplicate(car: PlayerCar, carName: string, refund: number) {
    if (
      !supabase ||
      car.acquisition_source !== 'shop' ||
      car.is_equipped ||
      (playerData?.cars.filter((owned) => owned.car_id === car.car_id).length ?? 0) < 2 ||
      sellingId !== null
    ) return

    const confirmed = window.confirm(
      `Sell this extra copy of ${carName} for ${formatNumber(refund)} coins? This cannot be undone.`,
    )
    if (!confirmed) return

    setSellingId(car.id)
    setSaleError('')
    setSaleNotice('')
    const requestId = saleRequestIds.current.get(car.id) ?? crypto.randomUUID()
    saleRequestIds.current.set(car.id, requestId)

    try {
      const { data, error } = await supabase.functions.invoke('crate-admin', {
        body: {
          action: 'sell_duplicate',
          player_car_id: car.id,
          request_id: requestId,
        },
      })
      if (error) {
        throw new Error(await getFunctionErrorMessage(error, 'That duplicate could not be sold.'))
      }
      if (data?.error) throw new Error(String(data.error))
      if (typeof data?.refund_coins !== 'number') {
        throw new Error('The sale response was incomplete. Refresh your Garage before retrying.')
      }

      saleRequestIds.current.delete(car.id)
      await refreshPlayerData()
      setSaleNotice(`Sold the extra ${carName} for +${formatNumber(data.refund_coins)} coins.`)
    } catch (cause) {
      setSaleError(cause instanceof Error ? cause.message : 'That duplicate could not be sold.')
    } finally {
      setSellingId(null)
    }
  }

  if (playerDataLoading && !playerData) {
    return <main className="garage-page"><p className="garage-status">Loading your garage…</p></main>
  }

  if (playerDataError || !playerData) {
    return (
      <main className="garage-page">
        <section className="garage-error">
          <h1>We couldn't load your garage</h1>
          <p>{playerDataError || 'Your saved player data is not available yet.'}</p>
          <button type="button" onClick={() => { void refreshPlayerData() }}>Try again</button>
        </section>
      </main>
    )
  }

  const equippedCar = playerData.cars.find(car => car.is_equipped)
  const equippedInfo = equippedCar ? getCarInfo(equippedCar) : null

  return (
    <main className="garage-page">
      <header className="garage-header">
        <div>
          <p className="garage-eyebrow">DIAMOND TYPE GARAGE</p>
          <h1>{displayName || username || 'Racer'}'s Garage</h1>
          <p className="garage-handle">@{username || 'player'}</p>
        </div>
        <div className="garage-wallet" aria-label="Coin balance">
          <span className="garage-coin-symbol">◈</span>
          <div><span>YOUR COINS</span><strong>{formatNumber(playerData.wallet.coins)}</strong></div>
        </div>
      </header>

      <section className="garage-feature">
        <div className="garage-feature-copy">
          <p className="garage-eyebrow">CURRENTLY EQUIPPED</p>
          <h2>{equippedInfo?.name || 'No vehicle equipped'}</h2>
          <span className={`garage-rarity rarity-${equippedInfo?.rarity.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'common'}`}>{equippedInfo?.rarity || '—'}</span>
          <p>Cosmetic vehicle. Every car races on equal terms.</p>
        </div>
        <div className="garage-feature-art">
          {equippedInfo?.image
            ? <img src={equippedInfo.image} alt={equippedInfo.name} />
            : <span className="garage-art-placeholder">◆</span>}
        </div>
      </section>

      <section className="garage-stats" aria-label="Racing statistics">
        <div><span>RACES</span><strong>{formatNumber(playerData.stats.races_completed)}</strong></div>
        <div><span>WINS</span><strong>{formatNumber(playerData.stats.wins)}</strong></div>
        <div><span>AVERAGE WPM</span><strong>{Number(playerData.stats.average_wpm).toFixed(0)}</strong></div>
      </section>

      <section className="garage-collection">
        <div className="garage-collection-heading">
          <div><p className="garage-eyebrow">YOUR VEHICLES</p><h2>Collection</h2></div>
          <span>{playerData.cars.length} {playerData.cars.length === 1 ? 'car' : 'cars'} owned</span>
        </div>
        {equipError && <p className="garage-error-message" role="alert">{equipError}</p>}
        {saleError && <p className="garage-error-message" role="alert">{saleError}</p>}
        {saleNotice && <p className="garage-sale-notice" role="status">{saleNotice}</p>}
        {groups.map(group => (
          <section className="garage-pack" key={group.name}>
            <div className="garage-pack-heading">
              <h3>{group.name}</h3>
              <span>{group.cars.length} owned</span>
            </div>
            <div className="garage-car-grid">
              {group.cars.map(car => {
                const info = getCarInfo(car)
                const equipped = car.is_equipped
                const rarityClass = info.rarity.toLowerCase().replace(/[^a-z0-9]+/g, '-')
                const duplicateCount = playerData.cars.filter((owned) => owned.car_id === car.car_id).length
                const duplicateRefund = Number(car.catalog_sell_value_coins ?? 0)
                const canSellDuplicate = car.acquisition_source === 'shop' && !equipped && duplicateCount > 1 && duplicateRefund > 0
                return (
                  <div className="garage-car-item" key={car.id}>
                    <button
                      type="button"
                      className={`garage-car-card rarity-${rarityClass}${equipped ? ' equipped' : ''}`}
                      onClick={() => { void equipCar(car) }}
                      disabled={equipped || equippingId !== null || sellingId !== null}
                      aria-pressed={equipped}
                      title={equipped ? 'Currently equipped' : `Equip ${info.name}`}
                    >
                      <span className="garage-car-art">
                        {info.image ? <img src={info.image} alt="" /> : <span className="garage-car-placeholder">◆</span>}
                      </span>
                      <span className="garage-car-info">
                        <strong>{info.name}</strong>
                        <span className="garage-rarity-label">{info.rarity}</span>
                        <span className="garage-car-state">{equippingId === car.id ? 'Equipping…' : equipped ? '✓ Equipped' : 'Click to equip'}</span>
                      </span>
                    </button>
                    {canSellDuplicate && (
                      <button
                        type="button"
                        className="garage-sell-duplicate"
                        onClick={() => { void sellDuplicate(car, info.name, duplicateRefund) }}
                        disabled={sellingId !== null || equippingId !== null}
                      >
                        {sellingId === car.id ? 'Selling…' : `Sell extra copy · +${formatNumber(duplicateRefund)} coins`}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        ))}
        {playerData.cars.length === 0 && <p className="garage-empty">Your collection is empty. Visit the Shop when crates become available.</p>}
      </section>
    </main>
  )
}
