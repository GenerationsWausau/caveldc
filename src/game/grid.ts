// The Brook: the shared grid of stones every character grows through.
// A shared center (the Brook) with six home regions around it, one per character,
// joined by bridges. Built by a fixed generator so the layout is identical on every
// device and every run.
//
// shortcut: node ids and types come from this generator, and saved progress refers to
// the ids. Changing the generator's numbers or order changes the grid under saved games;
// before launch that's fine, after launch freeze it or migrate saved ids.
import type { AreaId } from '../areas'

export type Stat = 'strength' | 'endurance' | 'wisdom' | 'faith' | 'loyalty'
export type CharacterId = 'david' | 'jonathan' | 'abiathar' | 'jashobeam' | 'eleazar' | 'shammah'
export type RegionId = 'fields' | 'court' | 'altar' | 'spear' | 'pass' | 'stronghold'

/** Which area's stones a stat costs: real habits in that area grow that stat. */
export const STAT_AREA: Record<Stat, AreaId> = {
  strength: 'fitness',
  endurance: 'health',
  wisdom: 'mental',
  faith: 'spiritual',
  loyalty: 'relational',
}

export const STAT_NAME: Record<Stat, string> = {
  strength: 'Strength',
  endurance: 'Endurance',
  wisdom: 'Wisdom',
  faith: 'Faith',
  loyalty: 'Loyalty',
}

export const STATS: Stat[] = ['strength', 'endurance', 'wisdom', 'faith', 'loyalty']

export interface Region {
  id: RegionId
  name: string
  character: CharacterId
  characterName: string
  lean: [Stat, Stat]
  /** Rank level that opens the bridge from the Brook into this region. 1 = always open. */
  bridgeLevel: number
}

// Clockwise from the top, as in the design.
export const REGIONS: Region[] = [
  { id: 'fields', name: 'The Fields', character: 'david', characterName: 'David', lean: ['faith', 'strength'], bridgeLevel: 1 },
  { id: 'court', name: 'The Court', character: 'jonathan', characterName: 'Jonathan', lean: ['wisdom', 'loyalty'], bridgeLevel: 8 },
  { id: 'altar', name: 'The Altar', character: 'abiathar', characterName: 'Abiathar', lean: ['faith', 'wisdom'], bridgeLevel: 14 },
  { id: 'spear', name: 'The Spear', character: 'jashobeam', characterName: 'Jashobeam', lean: ['strength', 'loyalty'], bridgeLevel: 14 },
  { id: 'pass', name: 'The Pass', character: 'eleazar', characterName: 'Eleazar', lean: ['strength', 'endurance'], bridgeLevel: 14 },
  { id: 'stronghold', name: 'The Stronghold', character: 'shammah', characterName: 'Shammah', lean: ['endurance', 'faith'], bridgeLevel: 14 },
]

/** Rank levels opening the outer bridge between each region and the next one clockwise. */
const OUTER_BRIDGE_LEVELS = [10, 12, 17, 20, 23, 26]

const ABILITY_NAMES: Record<Stat, string[]> = {
  faith: ['Prayer for healing', 'Psalm of refuge', 'Strengthened in the LORD'],
  wisdom: ['Feigned madness', 'Ambush', 'Scout ahead'],
  loyalty: ['Cover a friend', 'Water from Bethlehem', 'Rally the men'],
  strength: ['Michmash charge', 'Shield wall', 'Bow volley'],
  endurance: ['Second wind', 'Stand firm', 'Night march'],
}

export type NodeKind = 'stat' | 'ability' | 'start'

export interface GridNode {
  id: string
  x: number
  y: number
  kind: NodeKind
  stat: Stat
  region: RegionId | 'brook' | 'bridge'
  /** Ability nodes only. */
  name?: string
  /** Rank level needed before this node can be filled. */
  gateLevel?: number
  /** Start nodes only: the character who begins here. */
  startsHere?: CharacterId
}

export const STONE_COST: Record<NodeKind, number> = { stat: 1, ability: 3, start: 0 }

export const SIZE = 1600
const CENTER = SIZE / 2
const REGION_DISTANCE = 540
const REGION_RINGS = [
  { r: 64, n: 8 },
  { r: 128, n: 16 },
  { r: 200, n: 28 },
]
// Links left out of each region ring so paths branch instead of looping everywhere.
const RING_BREAKS = [new Set<number>(), new Set([3, 11]), new Set([6, 13, 20, 27])]
const REGION_ABILITY_SLOTS = [new Set<number>(), new Set([2, 10]), new Set([4, 11, 18, 25])]
const BROOK_RINGS = [
  { r: 100, n: 12 },
  { r: 170, n: 18 },
]
const BROOK_ABILITY_SLOTS = new Set([0, 6, 12])

/** Small fixed random sequence (mulberry32), so every build makes the same grid. */
function seeded(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rad = (deg: number) => (deg * Math.PI) / 180
const round = (n: number) => Math.round(n * 10) / 10

export interface Grid {
  nodes: GridNode[]
  byId: Map<string, GridNode>
  neighbors: Map<string, string[]>
  edges: [string, string][]
}

function build(): Grid {
  const random = seeded(7)
  const nodes: GridNode[] = []
  const edges: [string, string][] = []
  const abilityIndex: Record<Stat, number> = { strength: 0, endurance: 0, wisdom: 0, faith: 0, loyalty: 0 }

  const abilityName = (stat: Stat) => {
    const list = ABILITY_NAMES[stat]
    const i = abilityIndex[stat]++
    return list[i] ?? `Unwritten ${STAT_NAME[stat]} ability`
  }
  const add = (node: GridNode) => {
    nodes.push(node)
    return node.id
  }
  const link = (a: string, b: string) => edges.push([a, b])
  const pickStat = (lean: [Stat, Stat]): Stat => {
    const roll = random()
    if (roll < 0.4) return lean[0]
    if (roll < 0.7) return lean[1]
    const others = STATS.filter((s) => !lean.includes(s))
    return others[Math.floor(((roll - 0.7) / 0.3) * others.length)] ?? others[0]
  }
  /** The node of a ring closest to a point. */
  const nearest = (ids: string[], x: number, y: number) =>
    ids.reduce((best, id) => {
      const n = nodes.find((m) => m.id === id)!
      const b = nodes.find((m) => m.id === best)!
      return Math.hypot(n.x - x, n.y - y) < Math.hypot(b.x - x, b.y - y) ? id : best
    })

  // ---- the Brook, at the center ----
  const brookCenter = add({ id: 'brook-0', x: CENTER, y: CENTER, kind: 'stat', stat: 'faith', region: 'brook' })
  const brookRings = BROOK_RINGS.map(({ r, n }, ring) =>
    Array.from({ length: n }, (_, i) => {
      const a = rad(-90 + (360 / n) * i)
      const stat = STATS[(i + ring) % STATS.length]
      const ability = ring === 1 && BROOK_ABILITY_SLOTS.has(i)
      return add({
        id: `brook-${ring + 1}-${i}`,
        x: round(CENTER + r * Math.cos(a)),
        y: round(CENTER + r * Math.sin(a)),
        kind: ability ? 'ability' : 'stat',
        stat,
        name: ability ? abilityName(stat) : undefined,
        region: 'brook',
      })
    }),
  )
  brookRings[0].forEach((id) => link(brookCenter, id))
  brookRings.forEach((ring) => ring.forEach((id, i) => link(id, ring[(i + 1) % ring.length])))
  brookRings[0].forEach((id) => {
    const n = nodes.find((m) => m.id === id)!
    link(id, nearest(brookRings[1], n.x, n.y))
  })

  // ---- the six home regions ----
  const regionOuter: string[][] = []
  const regionCenters: { x: number; y: number }[] = []
  REGIONS.forEach((region, k) => {
    const angle = rad(-90 + 60 * k)
    const cx = CENTER + REGION_DISTANCE * Math.cos(angle)
    const cy = CENTER + REGION_DISTANCE * Math.sin(angle)
    regionCenters.push({ x: cx, y: cy })
    const start = add({
      id: `${region.id}-0`,
      x: round(cx),
      y: round(cy),
      kind: 'start',
      stat: region.lean[0],
      region: region.id,
      startsHere: region.character,
    })
    let flip = 0
    const rings = REGION_RINGS.map(({ r, n }, ring) =>
      Array.from({ length: n }, (_, i) => {
        // Rotate each ring so its first node faces the Brook, keeping paths short.
        const a = angle + Math.PI + rad((360 / n) * i)
        const ability = REGION_ABILITY_SLOTS[ring].has(i)
        const stat = ability ? region.lean[flip++ % 2] : pickStat(region.lean)
        return add({
          id: `${region.id}-${ring + 1}-${i}`,
          x: round(cx + r * Math.cos(a)),
          y: round(cy + r * Math.sin(a)),
          kind: ability ? 'ability' : 'stat',
          stat,
          name: ability ? abilityName(stat) : undefined,
          region: region.id,
        })
      }),
    )
    rings[0].forEach((id) => link(start, id))
    rings.forEach((ring, r) =>
      ring.forEach((id, i) => {
        if (!RING_BREAKS[r].has(i)) link(id, ring[(i + 1) % ring.length])
      }),
    )
    rings[0].forEach((id, j) => link(id, rings[1][j * 2]))
    rings[1].forEach((id, m) => {
      if (m % 2) return
      const n = nodes.find((x) => x.id === id)!
      link(id, nearest(rings[2], n.x + (n.x - cx) * 0.6, n.y + (n.y - cy) * 0.6))
    })
    regionOuter.push(rings[2])

    // Bridge from the Brook into this region, with its gate in the middle.
    const from = nodes.find((n) => n.id === nearest(brookRings[1], cx, cy))!
    const to = nodes.find((n) => n.id === nearest(rings[2], CENTER, CENTER))!
    let prev = from.id
    for (let b = 1; b <= 3; b++) {
      const t = b / 4
      const id = add({
        id: `bridge-${region.id}-${b}`,
        x: round(from.x + (to.x - from.x) * t),
        y: round(from.y + (to.y - from.y) * t),
        kind: 'stat',
        stat: region.lean[0],
        region: 'bridge',
        gateLevel: b === 2 && region.bridgeLevel > 1 ? region.bridgeLevel : undefined,
      })
      link(prev, id)
      prev = id
    }
    link(prev, to.id)
  })

  // ---- outer bridges between neighboring regions ----
  REGIONS.forEach((region, k) => {
    const next = (k + 1) % REGIONS.length
    const a = nodes.find((n) => n.id === nearest(regionOuter[k], regionCenters[next].x, regionCenters[next].y))!
    const b = nodes.find((n) => n.id === nearest(regionOuter[next], regionCenters[k].x, regionCenters[k].y))!
    let prev = a.id
    for (let s = 1; s <= 3; s++) {
      const t = s / 4
      const id = add({
        id: `outer-${region.id}-${s}`,
        x: round(a.x + (b.x - a.x) * t),
        y: round(a.y + (b.y - a.y) * t),
        kind: 'stat',
        stat: s === 2 ? REGIONS[next].lean[0] : region.lean[s % 2],
        region: 'bridge',
        gateLevel: s === 2 ? OUTER_BRIDGE_LEVELS[k] : undefined,
      })
      link(prev, id)
      prev = id
    }
    link(prev, b.id)
  })

  const byId = new Map(nodes.map((n) => [n.id, n]))
  const neighbors = new Map<string, string[]>(nodes.map((n) => [n.id, []]))
  for (const [a, b] of edges) {
    neighbors.get(a)!.push(b)
    neighbors.get(b)!.push(a)
  }
  return { nodes, byId, neighbors, edges }
}

export const GRID = build()

export function startNode(character: CharacterId): GridNode {
  return GRID.nodes.find((n) => n.startsHere === character)!
}

// ---- the rules for placing a stone ----

export type StoneCounts = Record<AreaId, number>

export type FillCheck = { ok: true } | { ok: false; reason: string }

/** Whether a character may fill a node now. Reasons are written for the player. */
export function canFill(node: GridNode, filled: Set<string>, level: number, available: StoneCounts): FillCheck {
  if (filled.has(node.id)) return { ok: false, reason: 'Already filled.' }
  if (node.gateLevel && level < node.gateLevel) {
    return { ok: false, reason: `A gate. It opens at level ${node.gateLevel}.` }
  }
  if (!GRID.neighbors.get(node.id)!.some((id) => filled.has(id))) {
    return { ok: false, reason: 'Too far. Fill a stone next to it first.' }
  }
  const cost = STONE_COST[node.kind]
  if (available[STAT_AREA[node.stat]] < cost) {
    return { ok: false, reason: `Needs ${cost} ${cost === 1 ? 'stone' : 'stones'} you haven't earned yet.` }
  }
  return { ok: true }
}

/**
 * Stones already placed, by area, across one or more characters' paths. Stones a
 * character arrived with (`free`) cost nothing.
 */
export function spentStones(filled: Iterable<string>, free: ReadonlySet<string> = new Set()): StoneCounts {
  const spent: StoneCounts = { health: 0, fitness: 0, mental: 0, spiritual: 0, relational: 0 }
  for (const id of filled) {
    const node = GRID.byId.get(id)
    if (node && !free.has(id)) spent[STAT_AREA[node.stat]] += STONE_COST[node.kind]
  }
  return spent
}

/** A character's stat totals: a base of 10, plus 1 for each stat node filled. */
export function statTotals(filled: Iterable<string>): Record<Stat, number> {
  // shortcut: base 10 and +1 per node are placeholders, until battles need real numbers.
  const totals: Record<Stat, number> = { strength: 10, endurance: 10, wisdom: 10, faith: 10, loyalty: 10 }
  for (const id of filled) {
    const node = GRID.byId.get(id)
    if (node?.kind === 'stat') totals[node.stat]++
  }
  return totals
}
