import { Flame, Hammer, Lock } from 'lucide-react'
import { useState } from 'react'
import { build, type GameState } from '../db'
import {
  BUILDINGS,
  CORD,
  GRACE_NIGHTS,
  MAX_FUEL,
  NIGHTLY_BURN,
  STREAK_MILESTONES,
  THINGS_PER_BUNDLE,
  type CampState,
} from '../game/camp'
import { CHAPTERS } from '../game/story'
import type { CaveState } from '../useCave'

/** Until Adullam, the people around David's fire are his flock. */
const MEN_FROM_LEVEL = 14

export function Camp({ cave, game, camp }: { cave: CaveState; game: GameState; camp: CampState }) {
  const [message, setMessage] = useState<{ id: string; text: string } | null>(null)
  const level = cave.level.level
  const flock = level < MEN_FROM_LEVEL
  const nextMilestone = STREAK_MILESTONES.find(([d]) => d > cave.streak)
  const keepsakes = CHAPTERS.flatMap((c) => (c.keepsake && game.keepsakes.includes(c.keepsake.id) ? [c.keepsake] : []))

  return (
    <>
      <header className="page-head">
        <h1>{flock ? 'The fold' : 'The camp'}</h1>
        <span className="brook-who">{camp.fire}</span>
      </header>

      <CampScene camp={camp} game={game} flock={flock} />

      <section className="card">
        <div className="camp-row">
          <span className="camp-label">
            <Flame size={16} aria-hidden /> The fire: {camp.fire}
          </span>
          <span className="camp-value">
            {camp.fuel}/{MAX_FUEL}
          </span>
        </div>
        <div className="bar">
          <div className="bar-fill" style={{ width: `${(camp.fuel / MAX_FUEL) * 100}%`, background: '#D18B2C' }} />
        </div>
        <p className="hint">
          Wood today: {camp.woodToday} {camp.woodToday === 1 ? 'bundle' : 'bundles'}. A bundle for every{' '}
          {THINGS_PER_BUNDLE} things done, a cord ({CORD} bundles) for a clean day. The fire burns {NIGHTLY_BURN} a
          night.
        </p>
        {camp.fire === 'Out' && (
          <p className="form-error">
            The fire is out ({camp.nightsOut} {camp.nightsOut === 1 ? 'night' : 'nights'}). After {GRACE_NIGHTS} nights,{' '}
            {flock ? 'sheep start to wander off' : 'people start to leave'}.
          </p>
        )}
        <div className="camp-row">
          <span className="camp-label">{flock ? 'Your flock' : 'People'}</span>
          <span className="camp-value">
            {camp.followers}/{camp.capacity}
          </span>
        </div>
        <p className="hint">A bigger fire draws more. Shelters make room for them.</p>
      </section>

      <section className="card">
        <div className="camp-row">
          <span className="camp-label">Stone</span>
          <span className="camp-value">{camp.stone}</span>
        </div>
        <p className="hint">
          Earned by keeping a day streak: at 3, 7, 10, 14, 21, 30, 50 and 100 days.
          {nextMilestone && ` Your streak is ${cave.streak}; next at ${nextMilestone[0]} days.`}
        </p>
      </section>

      <div className="section-head">
        <h2>Buildings</h2>
      </div>
      <ul className="habit-list">
        {BUILDINGS.map((b) => {
          const current = game.buildings[b.id] ?? 0
          const open = level >= b.level
          const maxed = current >= b.cost.length
          const cost = b.cost[current]
          return (
            <li key={b.id} className={`card building${open ? '' : ' is-locked'}`}>
              <div className="camp-row">
                <span className="camp-label">{b.name}</span>
                <span className="camp-value">
                  {current}/{b.cost.length}
                </span>
              </div>
              <p className="hint">{b.effect}</p>
              {!open ? (
                <p className="hint">
                  <Lock size={14} aria-hidden /> Opens at level {b.level}.
                </p>
              ) : maxed ? (
                <p className="form-ok">Fully built.</p>
              ) : (
                <button
                  className="btn btn-block"
                  disabled={camp.stone < cost}
                  onClick={async () => {
                    const problem = await build(b.id, level)
                    setMessage(problem ? { id: b.id, text: problem } : null)
                    if (!problem) navigator.vibrate?.(20)
                  }}
                >
                  <Hammer size={16} aria-hidden /> {current ? 'Upgrade' : 'Build'} · {cost} stone
                </button>
              )}
              {message?.id === b.id && <p className="form-error">{message.text}</p>}
            </li>
          )
        })}
      </ul>

      <section className="card remembrance">
        <p>
          <strong>Ebenezer:</strong> {game.memorials.length} memorial {game.memorials.length === 1 ? 'stone' : 'stones'},
          one for each skirmish won.
        </p>
        {keepsakes.length > 0 && (
          <p>
            <strong>Keepsakes:</strong> {keepsakes.map((k) => k.name).join(', ')}
          </p>
        )}
      </section>
    </>
  )
}

const FLAME_SCALE: Record<CampState['fire'], number> = { Blazing: 1.35, Burning: 1, Low: 0.7, Embers: 0.35, Out: 0 }

/** The camp drawn in rock art: it grows with the fire, the people and what you build. */
function CampScene({ camp, game, flock }: { camp: CampState; game: GameState; flock: boolean }) {
  const figures = Math.min(12, Math.ceil((camp.followers / Math.max(1, camp.capacity)) * 12))
  const scale = FLAME_SCALE[camp.fire]
  const tents = game.buildings.shelters ?? 0
  const cairn = Math.min(8, game.memorials.length)
  return (
    <svg className="camp-scene" viewBox="0 0 680 260" role="img" aria-label={`The fire is ${camp.fire.toLowerCase()}, with ${camp.followers} ${flock ? 'sheep' : 'people'}.`}>
      <rect width="680" height="260" rx="14" fill="#171412" />
      <g fill="#f4efe8" opacity="0.5">
        <circle cx="430" cy="30" r="1.5" /><circle cx="520" cy="55" r="1.2" /><circle cx="610" cy="35" r="1.6" /><circle cx="90" cy="40" r="1.3" />
      </g>
      {!flock && (
        <>
          <path d="M30 248 Q55 52 240 62 Q330 70 352 248 Z" fill="#0d0b0a" />
          <path d="M30 248 Q55 52 240 62 Q330 70 352 248" stroke="#3a5fb0" strokeWidth="14" strokeLinecap="round" fill="none" />
        </>
      )}
      <path d="M20 248 Q340 236 660 246" stroke="#D18B2C" strokeWidth="5" strokeLinecap="round" fill="none" />
      {scale > 0 && <circle cx="420" cy="210" r={60 * scale} fill="#D18B2C" opacity="0.1" />}
      <g strokeLinecap="round">
        <line x1="396" y1="240" x2="444" y2="222" stroke="#8a1a1a" strokeWidth="8" />
        <line x1="396" y1="222" x2="444" y2="240" stroke="#8a1a1a" strokeWidth="8" />
      </g>
      {scale > 0 ? (
        <g transform={`translate(420 228) scale(${scale}) translate(-420 -228)`}>
          <path d="M398 228 Q404 186 418 160 Q428 186 440 228 Z" fill="#D18B2C" />
          <path d="M406 228 Q412 200 420 184 Q428 202 432 228 Z" fill="#8a1a1a" opacity="0.8" />
          <path d="M414 228 Q417 210 421 200 Q425 212 427 228 Z" fill="#f4efe8" opacity="0.9" />
        </g>
      ) : (
        <path d="M420 215 Q410 195 424 178 Q434 162 426 145" stroke="#f4efe8" strokeWidth="3" fill="none" opacity="0.25" />
      )}
      {Array.from({ length: figures }, (_, i) => {
        const x = 470 + (i % 6) * 30 - (i >= 6 ? 15 : 0)
        const y = i >= 6 ? 214 : 236
        return flock ? (
          <g key={i} fill="#f4efe8" opacity="0.85">
            <ellipse cx={x} cy={y - 6} rx="10" ry="6" />
            <circle cx={x + 10} cy={y - 9} r="3.5" fill="#3a3028" />
          </g>
        ) : (
          <g key={i} stroke="#f4efe8" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.85">
            <circle cx={x} cy={y - 26} r="4" />
            <line x1={x} y1={y - 22} x2={x} y2={y - 9} />
            <line x1={x} y1={y - 9} x2={x - 5} y2={y} />
            <line x1={x} y1={y - 9} x2={x + 5} y2={y} />
          </g>
        )
      })}
      {Array.from({ length: tents }, (_, i) => (
        <polygon
          key={i}
          points={`${560 + i * 40},${flock ? 196 : 190} ${580 + i * 40},${flock ? 166 : 160} ${600 + i * 40},${flock ? 196 : 190}`}
          fill="none"
          stroke="#D18B2C"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      ))}
      {(game.buildings.well ?? 0) > 0 && <ellipse cx="120" cy="236" rx="22" ry="9" fill="none" stroke="#9a8a70" strokeWidth="5" />}
      {(game.buildings.watchtower ?? 0) > 0 && (
        <g stroke="#8a6a3c" strokeWidth="5" strokeLinecap="round">
          <line x1="80" y1="240" x2="90" y2="150" />
          <line x1="110" y1="240" x2="100" y2="150" />
          <line x1="78" y1="150" x2="112" y2="150" />
        </g>
      )}
      <g fill="#9a8a70">
        {Array.from({ length: cairn }, (_, i) => (
          <ellipse key={i} cx={300 + (i % 2)} cy={238 - i * 9} rx={Math.max(6, 18 - i * 2)} ry="6" />
        ))}
      </g>
    </svg>
  )
}
