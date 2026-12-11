// The camp: the fire, the people it draws, and the buildings that make the team stronger.
// Everything here is worked out by replaying your habit history day by day, so it can
// never drift out of step with what you actually did.
import { addDays, isScheduled, type EntryLike, type HabitLike, type Paused } from '../logic'

// ---- the fire ----

export const FIRE_STATES = ['Out', 'Embers', 'Low', 'Burning', 'Blazing'] as const
export type FireState = (typeof FIRE_STATES)[number]

/** Firewood is counted in bundles. A cord, earned on a clean day, is 4 bundles. */
export const THINGS_PER_BUNDLE = 5
export const CORD = 4
/** What the fire burns each night. An ordinary day (about 11 things done) holds it steady. */
export const NIGHTLY_BURN = 2
export const MAX_FUEL = 12
const START_FUEL = 6

export function fireState(fuel: number): FireState {
  if (fuel >= 10) return 'Blazing'
  if (fuel >= 6) return 'Burning'
  if (fuel >= 3) return 'Low'
  if (fuel >= 1) return 'Embers'
  return 'Out'
}

// ---- people ----

const START_FOLLOWERS = 5
const DAILY_ARRIVALS: Record<FireState, number> = { Blazing: 3, Burning: 2, Low: 1, Embers: 0, Out: 0 }
/** Nights the fire can be out before people start to leave. */
export const GRACE_NIGHTS = 3
export const LEAVE_SHARE = 0.1

// ---- buildings ----

export type BuildingId = 'shelters' | 'well' | 'watchtower' | 'armory' | 'altar'

export interface Building {
  id: BuildingId
  name: string
  /** Rank level that opens it. */
  level: number
  /** Stone needed for each level: index 0 builds it, the rest upgrade it. */
  cost: number[]
  effect: string
}

export const BUILDINGS: Building[] = [
  { id: 'shelters', name: 'Shelters', level: 1, cost: [2, 4, 7], effect: 'Room for 25 more people per level.' },
  { id: 'well', name: 'Well', level: 4, cost: [2, 4, 7], effect: 'The team has 10 more health per level.' },
  { id: 'watchtower', name: 'Watchtower', level: 6, cost: [3, 5, 8], effect: 'See how hard every enemy blow will land. Higher levels: coming with more chapters.' },
  { id: 'armory', name: 'Armory', level: 8, cost: [3, 5, 8], effect: 'Every attack hits 2 harder per level.' },
  { id: 'altar', name: 'Altar', level: 14, cost: [4, 6, 9], effect: 'Faith abilities are 20% stronger per level.' },
]

export type BuildingLevels = Partial<Record<BuildingId, number>>

export const BASE_CAPACITY = 25

export function capacity(levels: BuildingLevels): number {
  return BASE_CAPACITY + 25 * (levels.shelters ?? 0)
}

// ---- materials ----

/** Stone earned when a day streak reaches each milestone. Each pays once per streak. */
export const STREAK_MILESTONES: [days: number, stone: number][] = [
  [3, 1],
  [7, 2],
  [10, 2],
  [14, 3],
  [21, 4],
  [30, 5],
  [50, 7],
  [100, 10],
]

export function stoneSpent(levels: BuildingLevels): number {
  return BUILDINGS.reduce((sum, b) => sum + b.cost.slice(0, levels[b.id] ?? 0).reduce((a, c) => a + c, 0), 0)
}

// ---- the replay ----

export interface CampInput {
  entries: EntryLike[]
  habits: HabitLike[]
  doneById: Map<string, Set<string>>
  paused: Paused
  today: string
  buildings: BuildingLevels
}

export interface CampState {
  fuel: number
  fire: FireState
  /** Nights in a row the fire has been out. */
  nightsOut: number
  followers: number
  capacity: number
  /** Wood earned so far today, in bundles. */
  woodToday: number
  stoneEarned: number
  stone: number
}

export function woodForDay(day: string, input: Pick<CampInput, 'entries' | 'habits' | 'doneById'>, count: number): number {
  const scheduled = input.habits.filter((h) => isScheduled(h, day))
  const clean = scheduled.length > 0 && scheduled.every((h) => input.doneById.get(h.id)?.has(day))
  return Math.floor(count / THINGS_PER_BUNDLE) + (clean ? CORD : 0)
}

export function computeCamp(input: CampInput): CampState {
  const perDay = new Map<string, number>()
  for (const e of input.entries) {
    if (!input.paused(e.date)) perDay.set(e.date, (perDay.get(e.date) ?? 0) + 1)
  }
  const cap = capacity(input.buildings)
  const first = [...perDay.keys()].sort()[0] ?? input.today

  let fuel = START_FUEL
  let followers = START_FOLLOWERS
  let nightsOut = 0
  let streak = 0
  let stoneEarned = 0
  let woodToday = 0

  // shortcut: shelters' current capacity applies to the whole history, since building
  // dates aren't stored. Only matters if people would have outgrown older shelters.
  for (let day = first; day <= input.today; day = addDays(day, 1)) {
    if (input.paused(day)) continue // vacation: nothing burns, nothing is earned, streaks hold
    const count = perDay.get(day) ?? 0
    const wood = woodForDay(day, input, count)
    fuel = Math.min(MAX_FUEL, fuel + wood)
    if (count > 0) {
      streak++
      const milestone = STREAK_MILESTONES.find(([d]) => d === streak)
      if (milestone) stoneEarned += milestone[1]
    }
    if (day === input.today) {
      woodToday = wood // tonight's burn hasn't happened yet
      break
    }
    if (count === 0) streak = 0
    // Night falls.
    fuel = Math.max(0, fuel - NIGHTLY_BURN)
    const state = fireState(fuel)
    nightsOut = state === 'Out' ? nightsOut + 1 : 0
    if (nightsOut > GRACE_NIGHTS) followers -= Math.ceil(followers * LEAVE_SHARE)
    followers = Math.min(cap, followers + DAILY_ARRIVALS[state])
  }

  return {
    fuel,
    fire: fireState(fuel),
    nightsOut,
    followers: Math.max(0, Math.min(cap, followers)),
    capacity: cap,
    woodToday,
    stoneEarned,
    stone: Math.max(0, stoneEarned - stoneSpent(input.buildings)),
  }
}

/** What the camp adds to David in battle. */
export interface CampBonus {
  attack: number
  health: number
  faith: number
  readDamage: boolean
}

export function campBonus(levels: BuildingLevels, fire: FireState): CampBonus {
  return {
    attack: 2 * (levels.armory ?? 0) + (fire === 'Blazing' ? 3 : fire === 'Burning' ? 2 : 0),
    health: 10 * (levels.well ?? 0),
    faith: 1 + 0.2 * (levels.altar ?? 0),
    readDamage: (levels.watchtower ?? 0) > 0,
  }
}

export const NO_BONUS: CampBonus = { attack: 0, health: 0, faith: 1, readDamage: false }
