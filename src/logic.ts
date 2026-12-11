// Pure rules of the game: dates, streaks, levels and area scores.
// No storage or UI in here so every rule can be tested on its own.
import type { AreaId } from './areas'

export interface HabitLike {
  id: string
  area: AreaId
  days: number[] // weekdays the habit is scheduled, 0 = Sunday
  startDate: string
  archivedOn?: string
}

export interface EntryLike {
  date: string
  refId: string
  area: AreaId
  xp: number
}

/** The challenges dealt on one date. */
export interface DayLike {
  date: string
  challenges: { id: string; area: AreaId }[]
}

const NO_DAYS: ReadonlyMap<string, DayLike> = new Map()

// ---- vacation ----

/** A stretch of days, start and end both included, when progress is paused. */
export interface Vacation {
  start: string
  end: string
}

/**
 * Whether a date is paused. On a paused day nothing earns XP and nothing counts for or
 * against you: streaks and scores skip over it as if it weren't on the calendar.
 */
export type Paused = (key: string) => boolean

export const NEVER_PAUSED: Paused = () => false

export function pausedBy(vacations: Vacation[]): Paused {
  if (vacations.length === 0) return NEVER_PAUSED
  return (key) => vacations.some((v) => key >= v.start && key <= v.end)
}

/** The vacation that is under way or still to come, if any. Only one at a time. */
export function currentVacation(vacations: Vacation[], today: string): Vacation | undefined {
  return vacations.find((v) => v.end >= today)
}

/** Far enough back to step over any vacation when looking for days that count. */
const LOOKBACK_LIMIT_DAYS = 400

// ---- dates (local time, stored as YYYY-MM-DD so they sort as text) ----

export function dateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: string, n: number): string {
  const d = parseKey(key)
  d.setDate(d.getDate() + n)
  return dateKey(d)
}

export function todayKey(): string {
  return dateKey(new Date())
}

// ---- schedule ----

export function isScheduled(h: HabitLike, key: string): boolean {
  if (key < h.startDate) return false
  if (h.archivedOn && key >= h.archivedOn) return false
  return h.days.includes(parseKey(key).getDay())
}

// ---- streaks ----

/**
 * Consecutive scheduled days completed. Today not being done yet doesn't break it, and
 * paused days are stepped over without adding to it or breaking it.
 */
export function habitStreak(h: HabitLike, done: Set<string>, today: string, paused: Paused = NEVER_PAUSED): number {
  let streak = 0
  let key = today
  if (isScheduled(h, key) && !done.has(key)) key = addDays(key, -1)
  while (key >= h.startDate) {
    if (isScheduled(h, key) && !paused(key)) {
      if (!done.has(key)) break
      streak++
    }
    key = addDays(key, -1)
  }
  return streak
}

/** Consecutive days with at least one thing completed. Paused days are stepped over. */
export function dayStreak(activeDays: Set<string>, today: string, paused: Paused = NEVER_PAUSED): number {
  let key = today
  if (!paused(key) && !activeDays.has(key)) key = addDays(key, -1)
  let streak = 0
  for (let i = 0; i < LOOKBACK_LIMIT_DAYS; i++, key = addDays(key, -1)) {
    if (paused(key)) continue
    if (!activeDays.has(key)) break
    streak++
  }
  return streak
}

// ---- levels ----

/** XP needed to go from this level to the next. Each level costs 50 more than the last. */
export function xpForLevel(level: number): number {
  return 100 + (level - 1) * 50
}

export interface LevelInfo {
  level: number
  into: number // XP earned inside the current level
  needed: number // XP the current level takes in total
  rank: string
}

// One rank per chapter of David's journey; each opens the next chapter of the game.
export const RANKS: [number, string][] = [
  [1, 'Shepherd'],
  [4, 'Anointed'],
  [6, 'Armor-bearer'],
  [8, 'Giant-slayer'],
  [10, 'Commander'],
  [12, 'Fugitive'],
  [14, 'Captain of Adullam'],
  [17, 'Wilderness Leader'],
  [20, 'Lord of Ziklag'],
  [23, 'King of Judah'],
  [26, 'King of Israel'],
]

export function rankFor(level: number): string {
  let rank = RANKS[0][1]
  for (const [min, name] of RANKS) if (level >= min) rank = name
  return rank
}

export function levelInfo(totalXp: number): LevelInfo {
  let level = 1
  let left = Math.max(0, totalXp)
  while (left >= xpForLevel(level)) {
    left -= xpForLevel(level)
    level++
  }
  return { level, into: left, needed: xpForLevel(level), rank: rankFor(level) }
}

// ---- area scores ----

export const SCORE_WINDOW_DAYS = 30

/**
 * Ids of what counts toward a date's score: every scheduled habit, plus any challenge
 * from that day that was completed. Habits are commitments, so missing one costs you.
 * Challenges are extra credit: a finished one counts in your favour and a skipped one
 * is simply left out, so it can never pull a score down.
 */
function counted(
  habits: HabitLike[],
  doneById: Map<string, Set<string>>,
  days: ReadonlyMap<string, DayLike>,
  key: string,
  area?: AreaId,
): string[] {
  const ids: string[] = []
  for (const h of habits) {
    if ((!area || h.area === area) && isScheduled(h, key)) ids.push(h.id)
  }
  for (const ch of days.get(key)?.challenges ?? []) {
    if ((!area || ch.area === area) && doneById.get(ch.id)?.has(key)) ids.push(ch.id)
  }
  return ids
}

/**
 * 0-100 for an area over the last 30 days: the share of your scheduled habits you
 * did, lifted by any challenges you completed. Miss habits and it drops; skipping a
 * challenge costs nothing. Null when there is nothing to count. Today's habits only
 * count once done, so the score doesn't sag every morning.
 *
 * The 30 days are 30 days that weren't paused, so a vacation holds the score exactly
 * where it was instead of letting old days drift out of the window.
 */
export function areaScore(
  area: AreaId,
  habits: HabitLike[],
  doneById: Map<string, Set<string>>,
  today: string,
  days: ReadonlyMap<string, DayLike> = NO_DAYS,
  paused: Paused = NEVER_PAUSED,
): number | null {
  let asked = 0
  let done = 0
  for (const [i, key] of countedDays(today, paused)) {
    for (const id of counted(habits, doneById, days, key, area)) {
      const isDone = doneById.get(id)?.has(key) ?? false
      if (i === 0 && !isDone) continue
      asked++
      if (isDone) done++
    }
  }
  return asked === 0 ? null : Math.round((done / asked) * 100)
}

/** The last 30 unpaused dates, newest first, each with how many days back it is. */
function countedDays(today: string, paused: Paused): [number, string][] {
  const out: [number, string][] = []
  for (let i = 0; i < LOOKBACK_LIMIT_DAYS && out.length < SCORE_WINDOW_DAYS; i++) {
    const key = addDays(today, -i)
    if (!paused(key)) out.push([i, key])
  }
  return out
}

/** How complete a day was, 0-1, by the same rule as the scores. Null when nothing counted. */
export function dayCompletion(
  habits: HabitLike[],
  doneById: Map<string, Set<string>>,
  key: string,
  days: ReadonlyMap<string, DayLike> = NO_DAYS,
): number | null {
  const ids = counted(habits, doneById, days, key)
  if (ids.length === 0) return null
  return ids.filter((id) => doneById.get(id)?.has(key)).length / ids.length
}

export function groupDone(entries: EntryLike[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>()
  for (const e of entries) {
    let set = map.get(e.refId)
    if (!set) map.set(e.refId, (set = new Set()))
    set.add(e.date)
  }
  return map
}

// ---- history for the charts ----

/** Longest run of scheduled days completed, ever, stepping over paused days. */
export function bestStreak(h: HabitLike, done: Set<string>, today: string, paused: Paused = NEVER_PAUSED): number {
  let best = 0
  let run = 0
  const end = h.archivedOn && h.archivedOn < today ? h.archivedOn : today
  for (let key = h.startDate; key <= end; key = addDays(key, 1)) {
    if (!isScheduled(h, key) || paused(key)) continue
    if (done.has(key)) best = Math.max(best, ++run)
    else if (key !== today) run = 0
  }
  return best
}

/** 0-100: share of a habit's scheduled days done in the last 30 unpaused. Null if none were scheduled. */
export function habitRate(h: HabitLike, done: Set<string>, today: string, paused: Paused = NEVER_PAUSED): number | null {
  let asked = 0
  let hit = 0
  for (const [i, key] of countedDays(today, paused)) {
    if (!isScheduled(h, key)) continue
    const isDone = done.has(key)
    if (i === 0 && !isDone) continue
    asked++
    if (isDone) hit++
  }
  return asked === 0 ? null : Math.round((hit / asked) * 100)
}

export interface WeekXp {
  start: string // the Sunday the week begins on
  end: string
  xp: number
}

/** XP earned in each of the last `weeks` Sunday-to-Saturday weeks, oldest first. */
export function weeklyXp(entries: EntryLike[], today: string, weeks: number): WeekXp[] {
  const thisSunday = addDays(today, -parseKey(today).getDay())
  const out: WeekXp[] = []
  for (let i = weeks - 1; i >= 0; i--) {
    const start = addDays(thisSunday, -7 * i)
    out.push({ start, end: addDays(start, 6), xp: 0 })
  }
  for (const e of entries) {
    const week = out.find((w) => e.date >= w.start && e.date <= w.end)
    if (week) week.xp += e.xp
  }
  return out
}

/** An area's score as it stood at the end of each of the last `weeks` weeks, oldest first. */
export function scoreTrend(
  area: AreaId,
  habits: HabitLike[],
  doneById: Map<string, Set<string>>,
  today: string,
  days: ReadonlyMap<string, DayLike>,
  weeks: number,
  paused: Paused = NEVER_PAUSED,
): (number | null)[] {
  return Array.from({ length: weeks }, (_, i) =>
    areaScore(area, habits, doneById, addDays(today, -7 * (weeks - 1 - i)), days, paused),
  )
}

/** Moves one id up (-1) or down (+1) in a list, leaving the list unchanged at the ends. */
export function moveInOrder(ids: string[], id: string, delta: -1 | 1): string[] {
  const from = ids.indexOf(id)
  const to = from + delta
  if (from === -1 || to < 0 || to >= ids.length) return ids
  const next = [...ids]
  ;[next[from], next[to]] = [next[to], next[from]]
  return next
}
