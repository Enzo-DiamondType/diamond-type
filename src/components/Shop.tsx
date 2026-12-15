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
  sell_value_coins: number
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

function rarityClass(rarity: string) {
  return rarity.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

function formatCoins(value: number) {
  return new Intl.NumberFormat().format(Number(value) || 0)
}

function crateTheme(packId: string) {
  if (packId === 'street-series') return 'street'
  if (packId === 'velocity-series') return 'velocity'
  return 'apex'
}

export default function Shop({ onOpenGarage }: { onOpenGarage: () => void }) {
  const { playerData, refreshPlayerData } = useAuth()
  const [packs, setPacks] = useState<ShopPack[]>([])
  const [items, setItems] = useState<ShopItem[]>([])
  const [selectedPackId, setSelectedPackId] = useState('')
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
        if (error) throw new Error(await getFunctionErrorMessage(error, 'The Shop catalog could not be loaded.'))
        if (data?.error) throw new Error(String(data.error))
        if (!Array.isArray(data?.packs) || !Array.isArray(data?.items)) {
          throw new Error('The Shop returned an incomplete catalog.')
        }
        if (!active) return
        setPacks(data.packs as ShopPack[])
        setItems(data.items as ShopItem[])
        setSelectedPackId((current) => current || data.packs[0]?.id || '')
      } catch (cause) {
        if (active) setLoadError(cause instanceof Error ? cause.message : 'The Shop could not be loaded.')
      } finally {
        if (active) setLoading(false)
      }
    })()

    return () => { active = false }
  }, [])

  const selectedPack = useMemo(
    () => packs.find((pack) => pack.id === selectedPackId) ?? null,
    [packs, selectedPackId],
  )
  const selectedItems = useMemo(
    () => items.filter((item) => item.pack_id === selectedPackId).sort((a, b) => a.sort_order - b.sort_order),
    [items, selectedPackId],
  )
  const balance = Number(playerData?.wallet.coins ?? 0)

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
          <h1>The Shop is unavailable</h1>
          <p>{loadError}</p>
        </section>
      </main>
    )
  }

  return (
    <main className="shop-page">
      <header className="shop-header">
        <div>
          <p className="shop-eyebrow">DIAMOND TYPE · VEHICLE SHOWROOM</p>
          <h1>Find your next ride.</h1>
          <p>Browse themed crates, choose the exact car you want, and add it to your Garage.</p>
        </div>
        <div className="shop-wallet">
          <span className="shop-wallet-mark">◈</span>
          <div><span>YOUR COINS</span><strong>{formatCoins(balance)}</strong></div>
        </div>
      </header>

      <section className="shop-promise">
        <div className="shop-promise-icon">✓</div>
        <div>
          <strong>Every vehicle is shown before you buy.</strong>
          <p>These crates are curated collections, not random rolls. You select a specific car and see its full price upfront.</p>
        </div>
        <span className="shop-promise-tag">COINS ONLY</span>
      </section>

      <section className="shop-crate-section">
        <div className="shop-section-heading">
          <div><p className="shop-eyebrow">THE COLLECTIONS</p><h2>Choose a crate</h2></div>
          <span>{packs.length} collections · {items.length} vehicles</span>
        </div>
        <div className="shop-crate-grid">
          {packs.map((pack) => {
            const theme = crateTheme(pack.id)
            const crateItems = items.filter((item) => item.pack_id === pack.id)
            const isSelected = selectedPackId === pack.id
            const lowestPrice = crateItems.length > 0 ? Math.min(...crateItems.map((item) => item.price_coins)) : 0
            return (
              <article key={pack.id} className={`shop-crate-card theme-${theme}${isSelected ? ' selected' : ''}`}>
                <div className="shop-crate-visual" aria-hidden="true">
                  <span className="shop-crate-glow" />
                  <div className="shop-crate-box">
                    <span className="shop-crate-topline" />
                    <span className="shop-crate-diamond">◆</span>
                    <span className="shop-crate-label">DT</span>
                  </div>
                  <span className="shop-crate-orbit orbit-one" />
                  <span className="shop-crate-orbit orbit-two" />
                </div>
                <div className="shop-crate-copy">
                  <span className="shop-crate-kicker">{crateItems.length} VEHICLES · CURATED</span>
                  <h3>{pack.name}</h3>
                  <p>{pack.description}</p>
                  <div className="shop-crate-footer">
                    <span>From <strong>{formatCoins(lowestPrice)}</strong> coins</span>
                    <button type="button" className={isSelected ? 'active' : ''} onClick={() => setSelectedPackId(pack.id)}>
                      {isSelected ? 'Selected' : 'View collection'}
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {selectedPack && (
        <section className="shop-collection-detail">
          <div className="shop-detail-heading">
            <div>
              <p className="shop-eyebrow">CRATE CONTENTS</p>
              <h2>{selectedPack.name}</h2>
              <p>{selectedPack.description}</p>
            </div>
            <span className="shop-detail-count">{selectedItems.length} guaranteed choices</span>
          </div>

          {purchaseError && <p className="shop-error" role="alert">{purchaseError}</p>}

          <div className="shop-vehicle-grid">
            {selectedItems.map((item) => {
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
                      <span className="shop-resale">DUPLICATE SELL-BACK +{formatCoins(item.sell_value_coins)} COINS</span>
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
                            : `Add to Garage · ${formatCoins(item.price_coins)}`}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
          <p className="shop-detail-footnote">You can own more than one copy. Extra Shop copies can be sold from your Garage for a 20% coin refund. Test Pack grants are not sellable.</p>
        </section>
      )}

      <section className="shop-bottom-note">
        <span className="shop-bottom-note-icon">◆</span>
        <div><strong>Cosmetics only. Fair races.</strong><p>Vehicles never change speed, acceleration, typing rewards, or race outcomes.</p></div>
      </section>

      {purchaseResult && (
        <div className="shop-reveal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPurchaseResult(null) }}>
          <section className={`shop-reveal rarity-${rarityClass(purchaseResult.car.rarity)}`} role="dialog" aria-modal="true" aria-labelledby="shop-reveal-title">
            <button type="button" className="shop-reveal-close" onClick={() => setPurchaseResult(null)} aria-label="Close purchase result">×</button>
            <p className="shop-eyebrow">VEHICLE UNLOCKED · {selectedPack?.name || 'COLLECTION'}</p>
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
