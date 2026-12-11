import { useLiveQuery } from 'dexie-react-hooks'
import { LocateFixed, Minus, Plus } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AREAS, AREA_BY_ID } from '../areas'
import { Sheet } from '../components/Sheet'
import { getGame, placeStone } from '../db'
import {
  canFill,
  GRID,
  REGIONS,
  SIZE,
  spentStones,
  STAT_AREA,
  STAT_NAME,
  STATS,
  statTotals,
  STONE_COST,
  type CharacterId,
  type GridNode,
} from '../game/grid'
import { filledFor, GRANTED, nameOf, party } from '../game/party'
import { stonesAvailable, stonesEarned } from '../game/stones'
import type { CaveState } from '../useCave'

const MIN_SCALE = 0.35
const MAX_SCALE = 1.2
const colorOf = (node: GridNode) => AREA_BY_ID[STAT_AREA[node.stat]].color

export function Brook({ cave }: { cave: CaveState }) {
  const members = party(cave.level.level)
  const [picked, setPicked] = useState<CharacterId>('david')
  const character = members.includes(picked) ? picked : 'david'
  const name = nameOf(character)
  const game = useLiveQuery(getGame, [])
  const [scale, setScale] = useState(0.6)
  const [selected, setSelected] = useState<GridNode | null>(null)
  const [error, setError] = useState('')
  const mapRef = useRef<HTMLDivElement>(null)
  const keepCenter = useRef<{ x: number; y: number } | null>(null)
  const centered = useRef<CharacterId | null>(null)

  const mineList = useMemo(() => (game ? filledFor(game.filled, character) : []), [game, character])
  const mine = useMemo(() => new Set(mineList), [mineList])
  const earned = useMemo(() => stonesEarned(cave.entries, cave.paused), [cave.entries, cave.paused])
  const spent = useMemo(() => spentStones(Object.values(game?.filled ?? {}).flat(), GRANTED), [game])
  const available = stonesAvailable(earned, spent)
  const stats = statTotals(mineList)
  const standing = GRID.byId.get(mineList[mineList.length - 1] ?? '')

  const centerOn = (x: number, y: number, s = scale) => {
    const el = mapRef.current
    if (el) el.scrollTo({ left: x * s - el.clientWidth / 2, top: y * s - el.clientHeight / 2 })
  }

  // Open on where the chosen character stands, and follow them when you switch.
  useEffect(() => {
    if (!game || centered.current === character || !standing) return
    centered.current = character
    centerOn(standing.x, standing.y)
  })

  // Zooming keeps the same spot in the middle of the view.
  useLayoutEffect(() => {
    const c = keepCenter.current
    if (c) centerOn(c.x, c.y)
    keepCenter.current = null
  }, [scale])

  const zoom = (factor: number) => {
    const el = mapRef.current
    if (el) {
      keepCenter.current = {
        x: (el.scrollLeft + el.clientWidth / 2) / scale,
        y: (el.scrollTop + el.clientHeight / 2) / scale,
      }
    }
    setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s * factor)))
  }

  const place = async () => {
    if (!selected) return
    const problem = await placeStone(character, selected.id, cave.level.level)
    if (problem) return setError(problem)
    navigator.vibrate?.(20)
    setSelected(null)
  }

  if (!game) return null

  return (
    <>
      <header className="page-head">
        <h1>The Brook</h1>
        {members.length === 1 && <span className="brook-who">David</span>}
      </header>
      {members.length > 1 && (
        <div className="who-picker" role="tablist" aria-label="Whose stones to place">
          {members.map((c) => (
            <button key={c} role="tab" aria-selected={c === character} onClick={() => setPicked(c)}>
              {nameOf(c)}
            </button>
          ))}
        </div>
      )}

      <section className="stone-bar" aria-label="Stones you can place">
        {AREAS.map((a) => (
          <div key={a.id} className="stone-chip" style={{ '--area': a.color } as React.CSSProperties}>
            <span className="stone-dot" aria-hidden />
            <span className="stone-count">{available[a.id]}</span>
            <span className="stone-name">{a.short}</span>
          </div>
        ))}
      </section>

      <section className="stat-row" aria-label={`${name}'s stats`}>
        {STATS.map((s) => (
          <div key={s} className="stat-pill">
            <span>{STAT_NAME[s]}</span>
            <strong>{stats[s]}</strong>
          </div>
        ))}
      </section>

      <div className="brook-wrap">
        <div className="brook-map" ref={mapRef}>
          <svg
            width={SIZE * scale}
            height={SIZE * scale}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            role="img"
            aria-label="The Brook: stones joined by paths. Tap a stone to see it."
          >
            {GRID.edges.map(([a, b]) => {
              const na = GRID.byId.get(a)!
              const nb = GRID.byId.get(b)!
              const walked = mine.has(a) && mine.has(b)
              return (
                <line
                  key={`${a}|${b}`}
                  x1={na.x}
                  y1={na.y}
                  x2={nb.x}
                  y2={nb.y}
                  className={walked ? 'path path-walked' : 'path'}
                />
              )
            })}

            {REGIONS.map((r) => {
              const start = GRID.nodes.find((n) => n.startsHere === r.character)!
              return (
                <text key={r.id} x={start.x} y={start.y - 222} className="region-label" textAnchor="middle">
                  {r.name} · {r.characterName}
                </text>
              )
            })}
            <text x={SIZE / 2} y={SIZE / 2 - 196} className="region-label" textAnchor="middle">
              The Brook
            </text>

            {GRID.nodes.map((n) => (
              <StoneNode
                key={n.id}
                node={n}
                filled={mine.has(n.id)}
                next={!mine.has(n.id) && GRID.neighbors.get(n.id)!.some((id) => mine.has(id))}
                locked={!!n.gateLevel && cave.level.level < n.gateLevel}
                onSelect={() => {
                  setError('')
                  setSelected(n)
                }}
              />
            ))}

            {standing && (
              <circle cx={standing.x} cy={standing.y} r={30} className="standing-ring" />
            )}
          </svg>
        </div>

        <div className="zoom-controls">
          <button className="icon-btn" aria-label="Zoom in" onClick={() => zoom(1.25)}>
            <Plus size={20} aria-hidden />
          </button>
          <button className="icon-btn" aria-label="Zoom out" onClick={() => zoom(0.8)}>
            <Minus size={20} aria-hidden />
          </button>
          <button
            className="icon-btn"
            aria-label={`Find ${name}`}
            onClick={() => standing && centerOn(standing.x, standing.y)}
          >
            <LocateFixed size={20} aria-hidden />
          </button>
        </div>
      </div>
      <p className="hint">Every habit you complete earns a stone in its area, up to 5 per area a day.</p>

      {selected && (
        <StoneSheet
          node={selected}
          filled={mine.has(selected.id)}
          check={canFill(selected, mine, cave.level.level, available)}
          error={error}
          onPlace={place}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  )
}

interface NodeProps {
  node: GridNode
  filled: boolean
  next: boolean
  locked: boolean
  onSelect: () => void
}

function StoneNode({ node, filled, next, locked, onSelect }: NodeProps) {
  const color = colorOf(node)
  const r = node.kind === 'stat' ? 13 : node.kind === 'ability' ? 19 : 22
  const label = node.name ?? `${STAT_NAME[node.stat]} stone`
  return (
    <g
      className={`stone${filled ? ' is-filled' : ''}${next ? ' is-next' : ''}${locked ? ' is-locked' : ''}`}
      style={{ '--area': color } as React.CSSProperties}
      onClick={onSelect}
      data-node={node.id}
      role="button"
      aria-label={`${label}${filled ? ', filled' : ''}${locked ? ', behind a gate' : ''}`}
    >
      {/* A larger invisible circle so small stones are easy to tap. */}
      <circle cx={node.x} cy={node.y} r={r + 10} className="stone-hit" />
      {node.kind === 'stat' ? (
        <ellipse cx={node.x} cy={node.y} rx={r + 2} ry={r} className="stone-body" />
      ) : (
        <circle cx={node.x} cy={node.y} r={r} className="stone-body" />
      )}
      {filled && <ellipse cx={node.x - 4} cy={node.y - 4} rx={5} ry={3} className="stone-shine" />}
      {node.kind === 'ability' && (
        <polygon
          points={`${node.x},${node.y - 7} ${node.x + 7},${node.y} ${node.x},${node.y + 7} ${node.x - 7},${node.y}`}
          className="stone-mark"
        />
      )}
      {node.kind === 'start' && <circle cx={node.x} cy={node.y} r={r + 6} className="start-ring" />}
      {node.gateLevel && (
        <path
          d={`M${node.x - 15} ${node.y + 16} L${node.x - 15} ${node.y - 6} Q${node.x} ${node.y - 24} ${node.x + 15} ${node.y - 6} L${node.x + 15} ${node.y + 16}`}
          className="gate-arch"
        />
      )}
    </g>
  )
}

interface SheetProps {
  node: GridNode
  filled: boolean
  check: ReturnType<typeof canFill>
  error: string
  onPlace: () => void
  onClose: () => void
}

function StoneSheet({ node, filled, check, error, onPlace, onClose }: SheetProps) {
  const area = AREA_BY_ID[STAT_AREA[node.stat]]
  const cost = STONE_COST[node.kind]
  const title =
    node.kind === 'ability'
      ? node.name!
      : node.kind === 'start'
        ? `${REGIONS.find((r) => r.character === node.startsHere)?.characterName}'s starting stone`
        : `${STAT_NAME[node.stat]} stone`
  return (
    <Sheet title={title} onClose={onClose} onSubmit={onPlace}>
      <div className="stone-facts" style={{ '--area': area.color } as React.CSSProperties}>
        {node.kind === 'ability' ? (
          <p>
            An ability, learned with {STAT_NAME[node.stat]}. What it does in battle comes with the battles in stage 2.
          </p>
        ) : node.kind === 'start' ? (
          <p>Where this character begins. It costs nothing.</p>
        ) : (
          <p>
            Raises <strong>{STAT_NAME[node.stat]}</strong> by 1.
          </p>
        )}
        {cost > 0 && (
          <p className="stone-cost">
            <span className="stone-dot" aria-hidden /> Costs {cost} {area.name} {cost === 1 ? 'stone' : 'stones'}
          </p>
        )}
        {node.gateLevel && <p className="hint">A gate: it opens at level {node.gateLevel}.</p>}
      </div>
      {filled ? (
        <p className="form-ok">Filled.</p>
      ) : check.ok ? (
        <button type="submit" className="btn btn-primary btn-block">
          Place stone
        </button>
      ) : (
        <p className="hint">{check.reason}</p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </Sheet>
  )
}
