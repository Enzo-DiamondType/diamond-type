import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getFunctionErrorMessage } from '../lib/functionError'
import './Leaderboards.css'

type SortMode = 'races' | 'average' | 'best'

type LeaderboardPlayer = {
  rank: number
  username: string
  display_name: string
  races_completed: number
  wins: number
  average_wpm: number
  best_wpm: number
  equipped_car_id: string
  equipped_car_name: string
  equipped_car_image_url: string | null
  is_current_user: boolean
}

type ProfileCar = {
  car_id: string
  name: string
  rarity: string
  image_url: string | null
  pack: string
  is_equipped: boolean
}

type PublicProfile = {
  username: string
  display_name: string
  races_completed: number
  wins: number
  average_wpm: number
  best_wpm: number
  cars_owned: number
  equipped_car_id: string | null
  equipped_car_name: string
  equipped_car_image_url: string | null
  owned_cars: ProfileCar[]
  is_current_user: boolean
}

const SORT_OPTIONS: { value: SortMode; label: string; title: string }[] = [
  { value: 'races', label: 'Most races', title: 'Rank players by completed races' },
  { value: 'average', label: 'Average WPM', title: 'Rank players by average WPM' },
  { value: 'best', label: 'Top WPM', title: 'Rank players by their best WPM' },
]

function number(value: number) {
  return new Intl.NumberFormat().format(Number(value) || 0)
}

function carName(carId: string | null) {
  if (!carId) return 'No vehicle'
  return carId.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

const PROFILE_RARITY_ORDER = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Diamond', 'Admin', 'Event-win-only']

function rarityRank(rarity: string) {
  const index = PROFILE_RARITY_ORDER.indexOf(rarity)
  return index < 0 ? PROFILE_RARITY_ORDER.length : index
}

export default function Leaderboards() {
  const [sort, setSort] = useState<SortMode>('races')
  const [players, setPlayers] = useState<LeaderboardPlayer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedHandle, setSelectedHandle] = useState<string | null>(null)
  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [refreshCounter, setRefreshCounter] = useState(0)
  const profileRequestId = useRef(0)

  useEffect(() => {
    let cancelled = false

    async function loadLeaderboard() {
      setLoading(true)
      setError('')
      if (!supabase) {
        setError('The player directory is not configured in this preview.')
        setLoading(false)
        return
      }

      try {
        const { data, error: invokeError } = await supabase.functions.invoke('player-directory', {
          body: { mode: 'leaderboard', sort },
        })
        if (cancelled) return

        if (invokeError || !Array.isArray(data?.players)) {
          const message = invokeError
            ? await getFunctionErrorMessage(invokeError, 'Could not load the leaderboard.')
            : (typeof data?.error === 'string' ? data.error : 'Could not load the leaderboard.')
          setError(message)
          setPlayers([])
        } else {
          setPlayers(data.players as LeaderboardPlayer[])
        }
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Could not load the leaderboard.')
          setPlayers([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadLeaderboard()
    return () => { cancelled = true }
  }, [sort, refreshCounter])

  useEffect(() => {
    if (!selectedHandle) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeProfile()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedHandle])

  function closeProfile() {
    profileRequestId.current += 1
    setSelectedHandle(null)
    setProfileLoading(false)
  }

  async function openProfile(handle: string) {
    const requestId = profileRequestId.current + 1
    profileRequestId.current = requestId
    setSelectedHandle(handle)
    setProfile(null)
    setProfileError('')
    setProfileLoading(true)

    if (!supabase) {
      setProfileError('The player directory is not configured.')
      setProfileLoading(false)
      return
    }

    try {
      const { data, error: invokeError } = await supabase.functions.invoke('player-directory', {
        body: { mode: 'profile', username: handle },
      })
      if (profileRequestId.current !== requestId) return
      if (invokeError || !data?.profile) {
        const message = invokeError
          ? await getFunctionErrorMessage(invokeError, 'Could not load this player profile.')
          : (typeof data?.error === 'string' ? data.error : 'Could not load this player profile.')
        setProfileError(message)
      } else {
        setProfile(data.profile as PublicProfile)
      }
    } catch (cause) {
      if (profileRequestId.current === requestId) {
        setProfileError(cause instanceof Error ? cause.message : 'Could not load this player profile.')
      }
    } finally {
      if (profileRequestId.current === requestId) setProfileLoading(false)
    }
  }

  return (
    <main className="leaderboard-page">
      <header className="leaderboard-header">
        <div>
          <p className="leaderboard-eyebrow">DIAMOND TYPE COMPETITION</p>
          <h1>Leaderboards</h1>
          <p>See how racers are doing across the game.</p>
        </div>
        <div className="leaderboard-note">
          <strong>Fair racing</strong>
          <span>Only saved race results count. Local CPU opponents do not add wins.</span>
        </div>
      </header>

      <section className="leaderboard-panel">
        <div className="leaderboard-toolbar">
          <div>
            <p className="leaderboard-eyebrow">PLAYER RANKINGS</p>
            <h2>{SORT_OPTIONS.find((option) => option.value === sort)?.label}</h2>
          </div>
          <div className="leaderboard-tabs" role="group" aria-label="Leaderboard category">
            {SORT_OPTIONS.map((option) => (
              <button
                type="button"
                key={option.value}
                className={sort === option.value ? 'selected' : ''}
                aria-pressed={sort === option.value}
                title={option.title}
                onClick={() => setSort(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="leaderboard-table-wrap">
          <div className="leaderboard-table-head" aria-hidden="true">
            <span>Rank</span>
            <span>Racer</span>
            <span className="numeric">Races</span>
            <span className="numeric">Average</span>
            <span className="numeric">Top WPM</span>
          </div>

          {loading ? (
            <p className="leaderboard-message">Loading saved player results…</p>
          ) : error ? (
            <div className="leaderboard-message error" role="alert">
              <p>{error}</p>
              <button type="button" onClick={() => setRefreshCounter((value) => value + 1)}>Try again</button>
            </div>
          ) : players.length === 0 ? (
            <p className="leaderboard-message">No completed races are on the leaderboard yet. Finish a race to get started!</p>
          ) : (
            <ol className="leaderboard-rows">
              {players.map((player) => (
                <li key={player.username}>
                  <button
                    type="button"
                    className={`leaderboard-row${player.is_current_user ? ' current-player' : ''}`}
                    onClick={() => { void openProfile(player.username) }}
                    aria-label={`Open ${player.display_name}'s public profile`}
                  >
                    <span className="leaderboard-rank">{player.rank === 1 ? '1' : number(player.rank)}</span>
                    <span className="leaderboard-racer">
                      <img
                        className="leaderboard-car-thumb"
                        src={player.equipped_car_image_url || '/cars/starter.png'}
                        alt={`${player.equipped_car_name} equipped`}
                        loading="lazy"
                      />
                      <span className="leaderboard-racer-copy">
                        <strong>{player.display_name || player.username}</strong>
                        <small>@{player.username}{player.is_current_user ? ' · You' : ''}</small>
                      </span>
                    </span>
                    <span className="numeric">{number(player.races_completed)}</span>
                    <span className="numeric">{Math.round(player.average_wpm)}</span>
                    <span className="numeric">{Math.round(player.best_wpm)}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
        <p className="leaderboard-footnote">Choose a racer to view their public profile. Rankings refresh when you change categories.</p>
      </section>

      {selectedHandle && (
        <div
          className="player-profile-backdrop"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) closeProfile() }}
        >
          <section className="player-profile-modal" role="dialog" aria-modal="true" aria-label="Public player profile">
            <button type="button" className="player-profile-close" onClick={closeProfile} aria-label="Close player profile">×</button>
            {profileLoading ? (
              <p className="leaderboard-message">Loading player profile…</p>
            ) : profileError ? (
              <p className="leaderboard-message error" role="alert">{profileError}</p>
            ) : profile ? (
              <>
                <div className="player-profile-hero">
                  <div className="player-profile-identity">
                    <p className="leaderboard-eyebrow">RACER PROFILE</p>
                    <h2 id="player-profile-title">{profile.display_name || profile.username}</h2>
                    <p className="player-profile-handle">@{profile.username}{profile.is_current_user ? ' · This is you' : ''}</p>
                  </div>
                  <div className="player-profile-equipped">
                    <img src={profile.equipped_car_image_url || '/cars/starter.png'} alt={profile.equipped_car_name} />
                    <span>EQUIPPED</span>
                    <strong>{profile.equipped_car_name}</strong>
                  </div>
                </div>
                <div className="player-profile-stats">
                  <div><span>RACES</span><strong>{number(profile.races_completed)}</strong></div>
                  <div><span>WINS</span><strong>{number(profile.wins)}</strong></div>
                  <div><span>AVERAGE WPM</span><strong>{Math.round(profile.average_wpm)}</strong></div>
                  <div><span>TOP WPM</span><strong>{Math.round(profile.best_wpm)}</strong></div>
                </div>
                <section className="player-profile-collection">
                  <div className="player-profile-collection-heading">
                    <div>
                      <span>PLAYER COLLECTION</span>
                      <strong>{number(profile.cars_owned)} {profile.cars_owned === 1 ? 'vehicle' : 'vehicles'}</strong>
                    </div>
                    <small>Sorted by rarity</small>
                  </div>
                  {profile.owned_cars.length === 0 ? (
                    <p className="player-profile-empty">No vehicles collected yet.</p>
                  ) : (
                    <div className="player-profile-car-grid">
                      {[...profile.owned_cars]
                        .sort((a, b) => rarityRank(a.rarity) - rarityRank(b.rarity) || a.name.localeCompare(b.name))
                        .map((car, index) => (
                          <article className={`player-profile-car-card rarity-${car.rarity.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} key={`${car.car_id}-${index}`}>
                            <div className="player-profile-car-art">
                              {car.image_url
                                ? <img src={car.image_url} alt={car.name} loading="lazy" />
                                : <span>◆</span>}
                              {car.is_equipped && <b>Equipped</b>}
                            </div>
                            <div className="player-profile-car-copy">
                              <strong>{car.name}</strong>
                              <small>{car.rarity}</small>
                              <span>{car.pack}</span>
                            </div>
                          </article>
                        ))}
                    </div>
                  )}
                </section>
              </>
            ) : null}
          </section>
        </div>
      )}
    </main>
  )
}
