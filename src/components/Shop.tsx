import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { supabase } from '../lib/supabase'
import { getFunctionErrorMessage } from '../lib/functionError'
import './Shop.css'

type ShopPack = {
  id: string
  name: string
  description: string
  sort_order: number
}

type ShopItem = {
  id: string
  pack_id: string
  car_id: string
  price_coins: number
  sort_order: number
  name: string
  rarity: string
  image_url: string
}

type PurchaseResult = {
  purchase_id: string
  player_car_id: string
  price_coins: number
  already_processed: boolean
  car: {
    car_id: string
    name: string
    rarity: string
    image_url: string
  }
}

const RARITY_ORDER = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Diamond', 'Admin', 'Event-win-only']

function rarityClass(rarity: string) {
  return rarity.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

function formatCoins(value: number) {
  return new Intl.NumberFormat().format(Number(value) || 0)
}

function rarityRank(rarity: string) {
  const index = RARITY_ORDER.indexOf(rarity)
  return index < 0 ? RARITY_ORDER.length : index
}

export default function Shop({ onOpenGarage }: { onOpenGarage: () => void }) {
  const { playerData, refreshPlayerData } = useAuth()
  const [pack, setPack] = useState<ShopPack | null>(null)
  const [items, setItems] = useState<ShopItem[]>([])
  const [loading, setLoading] = useState(Boolean(supabase))
  const [loadError, setLoadError] = useState(() => supabase ? '' : 'The Shop service is not configured.')
  const [buyingItemId, setBuyingItemId] = useState<string | null>(null)
  const [purchaseError, setPurchaseError] = useState('')
  const [purchaseResult, setPurchaseResult] = useState<PurchaseResult | null>(null)
  const requestIds = useRef(new Map<string, string>())

  useEffect(() => {
    let active = true
    if (!supabase) return

    void (async () => {
      try {
        const { data, error } = await supabase.functions.invoke('crate-admin', {
          body: { action: 'get_shop_catalog' },
        })
        if (error) throw new Error(await getFunctionErrorMessage(error, 'The Test Crate could not be loaded.'))
        if (data?.error) throw new Error(String(data.error))
        if (!Array.isArray(data?.packs) || !Array.isArray(data?.items)) {
          throw new Error('The Test Crate returned an incomplete catalog.')
        }
        if (!active) return
        setPack(data.packs[0] as ShopPack | undefined ?? null)
        setItems(data.items as ShopItem[])
      } catch (cause) {
        if (active) setLoadError(cause instanceof Error ? cause.message : 'The Test Crate could not be loaded.')
      } finally {
        if (active) setLoading(false)
      }
    })()

    return () => { active = false }
  }, [])

  const sortedItems = useMemo(
    () => [...items].sort((a, b) => rarityRank(a.rarity) - rarityRank(b.rarity) || a.name.localeCompare(b.name)),
    [items],
  )
  const balance = Number(playerData?.wallet.coins ?? 0)
  const lowestPrice = sortedItems.length > 0 ? Math.min(...sortedItems.map((item) => item.price_coins)) : 0
  const highestPrice = sortedItems.length > 0 ? Math.max(...sortedItems.map((item) => item.price_coins)) : 0

  async function buyCar(item: ShopItem) {
    if (!supabase || buyingItemId) return
    setBuyingItemId(item.id)
    setPurchaseError('')
    const requestId = requestIds.current.get(item.id) ?? crypto.randomUUID()
    requestIds.current.set(item.id, requestId)

    try {
      const { data, error } = await supabase.functions.invoke('crate-admin', {
        body: {
          action: 'buy_car',
          shop_item_id: item.id,
          request_id: requestId,
        },
      })
      if (error) throw new Error(await getFunctionErrorMessage(error, 'That vehicle could not be purchased.'))
      if (data?.error) throw new Error(String(data.error))
      if (!data?.car || typeof data.price_coins !== 'number') {
        throw new Error('The Shop returned an incomplete purchase result.')
      }

      requestIds.current.delete(item.id)
      setPurchaseResult(data as PurchaseResult)
      await refreshPlayerData()
    } catch (cause) {
      setPurchaseError(cause instanceof Error ? cause.message : 'That vehicle could not be purchased.')
    } finally {
      setBuyingItemId(null)
    }
  }

  if (loading) {
    return <main className="shop-page"><p className="shop-loading">Opening the showroom…</p></main>
  }

  if (loadError) {
    return (
      <main className="shop-page">
        <section className="shop-empty-state">
          <p className="shop-eyebrow">DIAMOND TYPE SHOWROOM</p>
          <h1>The Test Crate is unavailable</h1>
          <p>{loadError}</p>
        </section>
      </main>
    )
  }

  return (
    <main className="shop-page shop-single-crate">
      <header className="shop-header">
        <div>
          <p className="shop-eyebrow">DIAMOND TYPE · VEHICLE SHOWROOM</p>
          <h1>One crate. Your next ride.</h1>
          <p>{pack?.description || 'The complete vehicle collection in one place.'}</p>
        </div>
        <div className="shop-wallet">
          <span className="shop-wallet-mark">◈</span>
          <div><span>YOUR COINS</span><strong>{formatCoins(balance)}</strong></div>
        </div>
      </header>

      <section className="shop-main-crate">
        <div className="shop-main-crate-art" aria-hidden="true">
          <span className="shop-main-crate-aura" />
          <span className="shop-main-crate-ring ring-a" />
          <span className="shop-main-crate-ring ring-b" />
          <div className="shop-main-crate-box">
            <span className="shop-main-crate-lid" />
            <span className="shop-main-crate-diamond">◆</span>
            <span className="shop-main-crate-brand">DIAMOND TYPE</span>
          </div>
          <span className="shop-main-crate-spark spark-a">✦</span>
          <span className="shop-main-crate-spark spark-b">✧</span>
        </div>
        <div className="shop-main-crate-copy">
          <p className="shop-eyebrow">THE COLLECTION</p>
          <h2>{pack?.name || 'Test Crate'}</h2>
          <p>All available vehicles are in one crate. Browse the contents, choose the exact car you want, and see its price before confirming.</p>
          <div className="shop-main-crate-stats">
            <div><strong>{sortedItems.length}</strong><span>VEHICLES</span></div>
            <div><strong>{formatCoins(lowestPrice)}–{formatCoins(highestPrice)}</strong><span>COIN RANGE</span></div>
            <div><strong>100%</strong><span>VISIBLE CONTENTS</span></div>
          </div>
          <span className="shop-main-crate-caption">No mystery results · No random drops</span>
        </div>
      </section>

      <section className="shop-promise">
        <div className="shop-promise-icon">✓</div>
        <div>
          <strong>Pick the vehicle you want.</strong>
          <p>Each car has a fixed price. Buying it adds that exact vehicle to your Garage. Vehicle purchases are permanent and cannot be sold back.</p>
        </div>
        <span className="shop-promise-tag">COINS ONLY</span>
      </section>

      <section className="shop-collection-detail">
        <div className="shop-detail-heading">
          <div>
            <p className="shop-eyebrow">TEST CRATE CONTENTS</p>
            <h2>Choose your vehicle</h2>
            <p>Vehicles are organized from common to rarest. Every price is shown up front.</p>
          </div>
          <span className="shop-detail-count">{sortedItems.length} available</span>
        </div>

        {purchaseError && <p className="shop-error" role="alert">{purchaseError}</p>}
        {sortedItems.length === 0 ? (
          <p className="shop-empty-collection">The crate is empty right now. Check back later.</p>
        ) : (
          <div className="shop-vehicle-grid">
            {sortedItems.map((item) => {
              const ownedCount = playerData?.cars.filter((car) => car.car_id === item.car_id).length ?? 0
              const shortBy = Math.max(0, item.price_coins - balance)
              return (
                <article key={item.id} className={`shop-vehicle-card rarity-${rarityClass(item.rarity)}`}>
                  <div className="shop-vehicle-art">
                    <span className="shop-vehicle-art-glow" />
                    <img
                      src={item.image_url}
                      alt={item.name}
                      loading="lazy"
                      onError={(event) => { event.currentTarget.style.opacity = '0' }}
                      onLoad={(event) => { event.currentTarget.style.opacity = '1' }}
                    />
                    <span className="shop-vehicle-rarity">{item.rarity}</span>
                  </div>
                  <div className="shop-vehicle-copy">
                    <span className="shop-vehicle-id">{item.car_id}</span>
                    <h3>{item.name}</h3>
                    <div className="shop-vehicle-meta">
                      <span className="shop-price">{formatCoins(item.price_coins)} <small>COINS</small></span>
                      {ownedCount > 0 && <span className="shop-owned">OWNED ×{ownedCount}</span>}
                    </div>
                    <button
                      type="button"
                      className="shop-buy-button"
                      onClick={() => { void buyCar(item) }}
                      disabled={buyingItemId !== null || shortBy > 0}
                    >
                      {buyingItemId === item.id
                        ? 'Adding to Garage…'
                        : shortBy > 0
                          ? `Need ${formatCoins(shortBy)} more coins`
                          : ownedCount > 0
                            ? `Buy another · ${formatCoins(item.price_coins)}`
                            : `Buy this vehicle · ${formatCoins(item.price_coins)}`}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
        <p className="shop-detail-footnote">Vehicle purchases are permanent. Cars cannot be sold, traded, or converted back into coins.</p>
      </section>

      <section className="shop-bottom-note">
        <span className="shop-bottom-note-icon">◆</span>
        <div><strong>Cosmetics only. Fair races.</strong><p>Vehicles never change speed, acceleration, typing rewards, or race outcomes.</p></div>
      </section>

      {purchaseResult && (
        <div className="shop-reveal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPurchaseResult(null) }}>
          <section className={`shop-reveal rarity-${rarityClass(purchaseResult.car.rarity)}`} role="dialog" aria-modal="true" aria-labelledby="shop-reveal-title">
            <button type="button" className="shop-reveal-close" onClick={() => setPurchaseResult(null)} aria-label="Close purchase result">×</button>
            <p className="shop-eyebrow">VEHICLE UNLOCKED</p>
            <div className="shop-reveal-opening-scene">
              <span className="shop-reveal-crate-lid" />
              <span className="shop-reveal-crate-gem">◆</span>
              <span className="shop-reveal-burst" />
              <img src={purchaseResult.car.image_url} alt={purchaseResult.car.name} />
            </div>
            <span className="shop-reveal-rarity">{purchaseResult.car.rarity}</span>
            <h2 id="shop-reveal-title">{purchaseResult.car.name}</h2>
            <p>{purchaseResult.already_processed ? 'This purchase was already processed.' : `Your new vehicle is ready. ${formatCoins(purchaseResult.price_coins)} coins were spent.`}</p>
            <div className="shop-reveal-actions">
              <button type="button" onClick={() => { setPurchaseResult(null); onOpenGarage() }}>View Garage</button>
              <button type="button" className="secondary" onClick={() => setPurchaseResult(null)}>Back to Shop</button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
