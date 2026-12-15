import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getFunctionErrorMessage } from '../lib/functionError'
import { useAuth } from '../auth/useAuth'
import './AdminPanel.css'

const RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Diamond', 'Admin', 'Event-win-only'] as const
type Rarity = typeof RARITIES[number]

type TestCar = {
  car_id: string
  pack_id: string
  name: string
  rarity: Rarity
  image_url: string
  is_enabled: boolean
  sort_order: number
}

type Pack = {
  id: string
  name: string
  description: string
  is_enabled: boolean
  admin_only: boolean
  test_only: boolean
  price_coins: number
}

type ShopSetting = {
  id: string
  pack_id: string
  car_id: string
  price_coins: number
  is_enabled: boolean
  sort_order: number
  pack_name?: string
  sell_value_coins: number
}

type ShopDraft = { price_coins: number; is_enabled: boolean }

type GrantResult = {
  grant_id: string
  player_car_id: string
  car: { car_id: string; name: string; rarity: Rarity; image_url: string }
  already_processed: boolean
}

function rarityClass(rarity: string) {
  return rarity.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

async function adminRequest<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.functions.invoke('crate-admin', {
    body: { action, ...payload },
  })
  if (error) throw new Error(await getFunctionErrorMessage(error, 'The admin request failed.'))
  if (data?.error) throw new Error(String(data.error))
  return data as T
}

export default function AdminPanel({ onOpenGarage }: { onOpenGarage: () => void }) {
  const { refreshPlayerData, playerData } = useAuth()
  const [pack, setPack] = useState<Pack | null>(null)
  const [cars, setCars] = useState<TestCar[]>([])
  const [shopItems, setShopItems] = useState<ShopSetting[]>([])
  const [shopDrafts, setShopDrafts] = useState<Record<string, ShopDraft>>({})
  const [shopSavingId, setShopSavingId] = useState<string | null>(null)
  const [previewCar, setPreviewCar] = useState<TestCar | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [tab, setTab] = useState<'catalog' | 'grants'>('catalog')
  const [grantingId, setGrantingId] = useState<string | null>(null)
  const [grantError, setGrantError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [result, setResult] = useState<GrantResult | null>(null)
  const [editCar, setEditCar] = useState<TestCar | null>(null)
  const [draftName, setDraftName] = useState('')
  const [draftRarity, setDraftRarity] = useState<Rarity>('Common')
  const [draftImageUrl, setDraftImageUrl] = useState('')
  const [savingCar, setSavingCar] = useState(false)
  const grantRequestIds = useRef(new Map<string, string>())

  const enabledCars = useMemo(() => cars.filter((car) => car.is_enabled), [cars])
  const ownedTestCars = playerData?.cars.filter((car) => car.acquisition_source === 'test_pack').length ?? 0

  const fetchCatalog = useCallback(async () => {
    return adminRequest<{ pack: Pack; items: TestCar[]; shop_items: ShopSetting[] }>('get_config')
  }, [])

  useEffect(() => {
    let active = true
    fetchCatalog()
      .then((data) => {
        if (!active) return
        setPack(data.pack)
        setCars(data.items)
        setShopItems(data.shop_items)
        setShopDrafts(Object.fromEntries(data.shop_items.map((item) => [item.id, {
          price_coins: item.price_coins,
          is_enabled: item.is_enabled,
        }])))
      })
      .catch((cause: unknown) => {
        if (active) setLoadError(cause instanceof Error ? cause.message : 'Could not load the Test Pack.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [fetchCatalog])

  function retryCatalog() {
    setLoading(true)
    setLoadError('')
    void fetchCatalog()
      .then((data) => {
        setPack(data.pack)
        setCars(data.items)
        setShopItems(data.shop_items)
        setShopDrafts(Object.fromEntries(data.shop_items.map((item) => [item.id, {
          price_coins: item.price_coins,
          is_enabled: item.is_enabled,
        }])))
      })
      .catch((cause: unknown) => {
        setLoadError(cause instanceof Error ? cause.message : 'Could not load the Test Pack.')
      })
      .finally(() => setLoading(false))
  }

  function updateShopDraft(itemId: string, patch: Partial<ShopDraft>) {
    setShopDrafts((current) => ({
      ...current,
      [itemId]: { ...current[itemId], ...patch },
    }))
  }

  async function saveShopItem(item: ShopSetting) {
    const draft = shopDrafts[item.id]
    if (!draft || shopSavingId) return
    if (!Number.isSafeInteger(draft.price_coins) || draft.price_coins < 1 || draft.price_coins > 10000) {
      setGrantError('Shop listing prices must be whole coin amounts from 1 to 10,000.')
      return
    }

    setShopSavingId(item.id)
    setGrantError('')
    setStatusMessage('')
    try {
      const data = await adminRequest<{ item: ShopSetting }>('update_shop_item', {
        shop_item_id: item.id,
        price_coins: draft.price_coins,
        is_enabled: draft.is_enabled,
      })
      setShopItems((current) => current.map((entry) => entry.id === item.id ? data.item : entry))
      setShopDrafts((current) => ({
        ...current,
        [item.id]: { price_coins: data.item.price_coins, is_enabled: data.item.is_enabled },
      }))
      setStatusMessage(`${cars.find((car) => car.car_id === item.car_id)?.name ?? item.car_id} Shop listing settings saved.`)
    } catch (cause) {
      setGrantError(cause instanceof Error ? cause.message : 'Could not save Test Crate settings.')
    } finally {
      setShopSavingId(null)
    }
  }

  async function grantCar(car: TestCar) {
    setGrantingId(car.car_id)
    setGrantError('')
    setStatusMessage('')
    const requestId = grantRequestIds.current.get(car.car_id) ?? crypto.randomUUID()
    grantRequestIds.current.set(car.car_id, requestId)
    try {
      const data = await adminRequest<GrantResult>('grant_car', {
        car_id: car.car_id,
        request_id: requestId,
      })
      grantRequestIds.current.delete(car.car_id)
      setResult(data)
      await refreshPlayerData()
      setStatusMessage(`${data.car.name} was added to your Garage.`)
    } catch (cause) {
      setGrantError(cause instanceof Error ? cause.message : 'Could not add that vehicle.')
    } finally {
      setGrantingId(null)
    }
  }

  function beginEdit(car: TestCar) {
    setEditCar(car)
    setDraftName(car.name)
    setDraftRarity(car.rarity)
    setDraftImageUrl(car.image_url)
    setGrantError('')
    setStatusMessage('')
  }

  async function saveCar() {
    if (!editCar) return
    setSavingCar(true)
    setGrantError('')
    setStatusMessage('')
    try {
      const data = await adminRequest<{ item: TestCar }>('update_car', {
        car_id: editCar.car_id,
        name: draftName.trim(),
        rarity: draftRarity,
        image_url: draftImageUrl.trim(),
      })
      setCars((current) => current.map((car) => car.car_id === editCar.car_id ? data.item : car))
      await refreshPlayerData()
      setEditCar(null)
      setStatusMessage(`${data.item.name} was updated.`)
    } catch (cause) {
      setGrantError(cause instanceof Error ? cause.message : 'Could not update that vehicle.')
    } finally {
      setSavingCar(false)
    }
  }

  if (loading) return <main className="admin-page"><p className="admin-loading">Loading the admin catalog…</p></main>

  if (loadError || !pack) {
    return (
      <main className="admin-page">
        <section className="admin-panel">
          <p className="admin-eyebrow">ADMIN PANEL</p>
          <h1>Test Pack</h1>
          <p className="admin-error" role="alert">{loadError || 'The pack was not found.'}</p>
          <button type="button" onClick={retryCatalog}>Try again</button>
        </section>
      </main>
    )
  }

  return (
    <main className="admin-page">
      <div className="admin-breadcrumb"><span>Diamond Type</span><span>/</span><span>Admin</span><span>/</span><span>Test Pack</span></div>
      <header className="admin-hero">
        <div className="admin-hero-copy">
          <p className="admin-eyebrow">ADMIN ONLY · CREATOR LAB</p>
          <h1>{pack.name}</h1>
          <p>{pack.description}</p>
          <div className="admin-meta-row">
            <span className="admin-chip free">● FREE TEST GRANTS</span>
            <span className="admin-chip">ADMIN ONLY</span>
            <span className="admin-chip">TEST CRATE CONTROLS</span>
          </div>
        </div>
        <div className="admin-hero-mark" aria-hidden="true">◆</div>
      </header>

      <div className="admin-tabs" role="tablist" aria-label="Admin sections">
        <button type="button" role="tab" aria-selected={tab === 'catalog'} className={tab === 'catalog' ? 'active' : ''} onClick={() => setTab('catalog')}>Vehicle catalog</button>
        <button type="button" role="tab" aria-selected={tab === 'grants'} className={tab === 'grants' ? 'active' : ''} onClick={() => setTab('grants')}>Test inventory</button>
      </div>

      {tab === 'catalog' ? (
        <section className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <p className="admin-eyebrow">PACK CONTENTS</p>
              <h2>Vehicle catalog</h2>
              <p>Edit the vehicle identity and artwork, grant a chosen car to your own Garage, or preview its rarity animation without spending coins or adding inventory.</p>
            </div>
            <span className="admin-chip">{enabledCars.length} AVAILABLE</span>
          </div>

          <div className="admin-test-pack-visual">
            <div className="admin-crate-icon" aria-hidden="true"><span>◆</span></div>
            <div>
              <h3>Test Pack · Prototype collection</h3>
              <p>This pack is visible only to administrators. Grants are free and deterministic: the exact vehicle you choose is the one added to your Garage. No coins are spent.</p>
            </div>
          </div>

          <div className="admin-info-grid">
            <div className="admin-info-card"><span>Admin test pack</span><strong>{pack.is_enabled ? 'Enabled' : 'Disabled'}</strong></div>
            <div className="admin-info-card"><span>Public Shop listings</span><strong>{shopItems.filter((item) => item.is_enabled).length}</strong></div>
            <div className="admin-info-card"><span>Admin grants</span><strong>FREE</strong></div>
          </div>

          <section className="admin-shop-settings">
            <div className="admin-shop-settings-head">
              <div>
                <p className="admin-eyebrow">PUBLIC SHOP CONTENTS</p>
                <h3>Three public collections</h3>
                <p>Manage the Street Series, Velocity Series, and Apex Series. Each listing keeps its own fixed price and resale value.</p>
              </div>
              <span className="admin-chip">{shopItems.filter((item) => item.is_enabled).length} ON DISPLAY</span>
            </div>
            <div className="admin-shop-settings-list">
              {shopItems.map((item) => {
                const car = cars.find((entry) => entry.car_id === item.car_id)
                const draft = shopDrafts[item.id] ?? { price_coins: item.price_coins, is_enabled: item.is_enabled }
                return (
                  <article className="admin-shop-setting-row" key={item.id}>
                    <div className="admin-shop-setting-car">
                      <img src={car?.image_url} alt="" />
                      <div><strong>{car?.name ?? item.car_id}</strong><small>{item.pack_name ?? item.pack_id} · {car?.rarity ?? 'Vehicle'} · {item.car_id} · resale +{item.sell_value_coins} coins</small></div>
                    </div>
                    <label className="admin-shop-toggle">
                      <input
                        type="checkbox"
                        checked={draft.is_enabled}
                        onChange={(event) => updateShopDraft(item.id, { is_enabled: event.target.checked })}
                      />
                      <span>{draft.is_enabled ? 'In crate' : 'Hidden'}</span>
                    </label>
                    <label className="admin-shop-price">
                      <span>PRICE</span>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        step={1}
                        value={draft.price_coins}
                        onChange={(event) => updateShopDraft(item.id, { price_coins: Number(event.target.value) })}
                      />
                      <small>coins</small>
                    </label>
                    <button
                      type="button"
                      className="secondary admin-shop-save"
                      onClick={() => { void saveShopItem(item) }}
                      disabled={shopSavingId !== null}
                    >
                      {shopSavingId === item.id ? 'Saving…' : 'Save'}
                    </button>
                  </article>
                )
              })}
            </div>
            <p className="admin-shop-safety-note">This crate uses direct selection: the buyer sees the exact vehicle and price before purchasing. There are no random odds or paid surprise pulls. Animation previews below are visual tests only.</p>
          </section>

          {grantError && <p className="admin-error" role="alert">{grantError}</p>}
          {statusMessage && <p className="admin-status" role="status">{statusMessage}</p>}

          <div className="admin-car-grid">
            {enabledCars.map((car) => (
              <article className={`admin-car-card rarity-${rarityClass(car.rarity)}`} key={car.car_id}>
                <div className="admin-car-art">
                  <img src={car.image_url} alt={car.name} loading="lazy" decoding="async" onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.parentElement?.classList.add('image-failed') }} />
                </div>
                <div className="admin-car-body">
                  <div className="admin-car-title-row">
                    <h3>{car.name}</h3>
                    <span className={`rarity-pill rarity-${rarityClass(car.rarity)}`}>{car.rarity}</span>
                  </div>
                  <code className="admin-car-id">{car.car_id}</code>
                  <div className="admin-car-actions">
                    <button type="button" disabled={grantingId !== null} onClick={() => { void grantCar(car) }}>
                      {grantingId === car.car_id ? 'Adding…' : 'Add to Garage'}
                    </button>
                    <button type="button" className="secondary" onClick={() => beginEdit(car)}>Edit details</button>
                    <button type="button" className="secondary" onClick={() => setPreviewCar(car)}>Preview opening</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="admin-panel">
          <div className="admin-panel-head">
            <div>
              <p className="admin-eyebrow">YOUR SANDBOX</p>
              <h2>Test inventory</h2>
              <p>Cars granted from the Test Pack appear in your normal Garage under the Test Pack section. Equip them there to see them in the race view.</p>
            </div>
            <span className="admin-chip free">NO COIN CHANGES</span>
          </div>
          <div className="admin-info-grid">
            <div className="admin-info-card"><span>Test cars in your Garage</span><strong>{ownedTestCars}</strong></div>
            <div className="admin-info-card"><span>Cars in this pack</span><strong>{enabledCars.length}</strong></div>
            <div className="admin-info-card"><span>Test grants</span><strong>Free</strong></div>
          </div>
          <div className="admin-note"><strong>Tip</strong><span>Use “Add to Garage” on the catalog tab, then open your Garage to equip the car. The test grant is recorded separately from race rewards.</span></div>
          <button type="button" onClick={onOpenGarage}>Open my Garage</button>
        </section>
      )}

      {editCar && (
        <div className="admin-reveal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingCar) setEditCar(null) }}>
          <section className="admin-reveal" role="dialog" aria-modal="true" aria-labelledby="admin-edit-title">
            <button type="button" className="admin-reveal-close" onClick={() => setEditCar(null)} disabled={savingCar} aria-label="Close editor">×</button>
            <div className="admin-reveal-content">
              <p className="admin-eyebrow">EDIT VEHICLE DETAILS</p>
              <h2 id="admin-edit-title">{editCar.car_id}</h2>
              <div className="admin-form-grid">
                <div className="admin-field">
                  <label htmlFor="test-car-name">Display name</label>
                  <input id="test-car-name" value={draftName} maxLength={40} onChange={(event) => setDraftName(event.target.value)} />
                </div>
                <div className="admin-field">
                  <label htmlFor="test-car-rarity">Rarity</label>
                  <select id="test-car-rarity" value={draftRarity} onChange={(event) => setDraftRarity(event.target.value as Rarity)}>
                    {RARITIES.map((rarity) => <option key={rarity} value={rarity}>{rarity}</option>)}
                  </select>
                </div>
              </div>
              <div className="admin-field admin-image-url-field">
                <label htmlFor="test-car-image">Vehicle image URL</label>
                <input
                  id="test-car-image"
                  type="url"
                  value={draftImageUrl}
                  maxLength={2048}
                  onChange={(event) => setDraftImageUrl(event.target.value)}
                  placeholder="https://example.com/vehicle.png"
                  autoComplete="off"
                />
                <small>Use a direct HTTPS image link. The preview updates as you edit it.</small>
                <div className="admin-image-preview">
                  {draftImageUrl.trim() ? (
                    <img
                      src={draftImageUrl}
                      alt="Vehicle image preview"
                      onError={(event) => { event.currentTarget.style.display = 'none' }}
                      onLoad={(event) => { event.currentTarget.style.display = 'block' }}
                    />
                  ) : <span>No image URL entered</span>}
                </div>
              </div>
              <div className="admin-edit-actions">
                <button type="button" className="secondary" onClick={() => setEditCar(null)} disabled={savingCar}>Cancel</button>
                <button type="button" onClick={() => { void saveCar() }} disabled={savingCar || !draftName.trim() || !draftImageUrl.trim().startsWith('https://')}>{savingCar ? 'Saving…' : 'Save changes'}</button>
              </div>
            </div>
          </section>
        </div>
      )}

      {previewCar && (
        <div className="admin-reveal-backdrop admin-preview-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreviewCar(null) }}>
          <section className={`admin-preview-reveal rarity-${rarityClass(previewCar.rarity)}`} role="dialog" aria-modal="true" aria-labelledby="admin-preview-title">
            <button type="button" className="admin-reveal-close" onClick={() => setPreviewCar(null)} aria-label="Close animation preview">×</button>
            <p className="admin-eyebrow">ADMIN ANIMATION PREVIEW · NO GRANT</p>
            <div className="admin-preview-crate-scene">
              <div className="admin-preview-crate">
                <span className="admin-preview-crate-lid" />
                <span className="admin-preview-crate-gem">◆</span>
              </div>
              <span className="admin-preview-energy" />
              <div className="admin-preview-car">
                <img src={previewCar.image_url} alt={previewCar.name} />
              </div>
            </div>
            <span className={`rarity-pill rarity-${rarityClass(previewCar.rarity)}`}>{previewCar.rarity}</span>
            <h2 id="admin-preview-title">{previewCar.name}</h2>
            <p className="admin-preview-description">Preview only. This does not spend coins, change inventory, or grant a vehicle.</p>
            <button type="button" onClick={() => setPreviewCar(null)}>Close preview</button>
          </section>
        </div>
      )}

      {result && (
        <div className="admin-reveal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setResult(null) }}>
          <section className={`admin-reveal rarity-${rarityClass(result.car.rarity)}`} role="dialog" aria-modal="true" aria-labelledby="admin-reveal-title">
            <button type="button" className="admin-reveal-close" onClick={() => setResult(null)} aria-label="Close reveal">×</button>
            <div className="admin-reveal-content">
              <p className="admin-eyebrow">TEST VEHICLE GRANTED</p>
              <div className="admin-reveal-art">
                <img src={result.car.image_url} alt={result.car.name} onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.parentElement?.classList.add('image-failed') }} />
              </div>
              <span className={`rarity-pill rarity-${rarityClass(result.car.rarity)}`}>{result.car.rarity}</span>
              <h2 id="admin-reveal-title">{result.car.name}</h2>
              <p>{result.already_processed ? 'This test grant was already processed.' : 'Added to your Garage. You can equip it now.'}</p>
              <div className="admin-reveal-actions">
                <button type="button" onClick={() => { setResult(null); onOpenGarage() }}>View Garage</button>
                <button type="button" className="secondary" onClick={() => setResult(null)}>Back to Test Pack</button>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
