// Everything is stored on the device in IndexedDB. No account, no server.
import Dexie, { type EntityTable } from 'dexie'
import type { AreaId } from './areas'
import {
  areasForDay,
  CHALLENGE_BY_ID,
  pickChallenge,
  REPEAT_GAP_DAYS,
  type Challenge,
} from './challenges'
import { BUILDINGS, computeCamp, type BuildingId, type BuildingLevels } from './game/camp'
import { canFill, GRID, spentStones, startNode, type CharacterId } from './game/grid'
import { filledFor, GRANTED, hasJoined } from './game/party'
import { stonesAvailable, stonesEarned } from './game/stones'
import { addDays, groupDone, moveInOrder, pausedBy, todayKey, type Vacation } from './logic'
import { DEFAULT_REMINDERS, type Reminder } from './reminders'

export interface Habit {
  id: string
  name: string
  area: AreaId
  days: number[]
  xp: number
  startDate: string
  archivedOn?: string
  order: number
}

/** One line in the XP ledger: something you completed on a given day. */
export interface Entry {
  id: string
  date: string
  kind: 'habit' | 'challenge'
  refId: string
  area: AreaId
  xp: number
  at: number
}

/** The challenges dealt for one date. Stored so they stay put once you've seen them. */
export interface Day {
  date: string
  challenges: Challenge[] // snapshots, so old days survive edits to the library
  swapped: boolean
}

/** One night's journal: three prompts and a free page. */
export interface JournalEntry {
  date: string
  win: string
  miss: string
  tomorrow: string
  notes: string
  updatedAt: number
}

export interface Meal {
  id: string
  date: string
  name: string
  calories?: number
  protein?: number
  at: number
}

/** Per-day nutrition extras that aren't meals. */
export interface FuelDay {
  date: string
  water: number // ounces
}

/** Daily nutrition targets. Any of them can be left unset. */
export interface Targets {
  calories?: number
  protein?: number
  water?: number // ounces
}

interface Setting {
  key: string
  value: unknown
}

class CaveDB extends Dexie {
  habits!: EntityTable<Habit, 'id'>
  entries!: EntityTable<Entry, 'id'>
  days!: EntityTable<Day, 'date'>
  journal!: EntityTable<JournalEntry, 'date'>
  meals!: EntityTable<Meal, 'id'>
  fuel!: EntityTable<FuelDay, 'date'>
  settings!: EntityTable<Setting, 'key'>

  constructor() {
    super('the-cave')
    this.version(1).stores({
      habits: 'id, area',
      entries: 'id, date, [refId+date]',
    })
    this.version(2).stores({ days: 'date' })
    this.version(3).stores({ journal: 'date', meals: 'id, date', fuel: 'date', settings: 'key' })
  }
}

export const db = new CaveDB()

/**
 * Brings data from the original five areas up to date. 'physical' was split into
 * health and fitness: habits filed there become Health (they can be moved by editing),
 * and challenges follow the library. 'financial' was removed: its habits are retired
 * and its challenges dropped from the days they were dealt, but XP already earned
 * there stays in your total. Safe to run any number of times.
 */
export async function migrateLegacyAreas() {
  const legacy = (area: string) => area === 'physical' || area === 'financial'
  await db.transaction('rw', db.habits, db.entries, db.days, async () => {
    await db.habits
      .filter((h) => legacy(h.area))
      .modify((h) => {
        if ((h.area as string) === 'physical') h.area = 'health'
        else if (!h.archivedOn) h.archivedOn = todayKey()
      })
    await db.entries
      .filter((e) => (e.area as string) === 'physical')
      .modify((e) => {
        e.area = (e.kind === 'challenge' && CHALLENGE_BY_ID.get(e.refId)?.area) || 'health'
      })
    await db.days
      .filter((d) => d.challenges.some((ch) => legacy(ch.area)))
      .modify((d) => {
        d.challenges = d.challenges
          .filter((ch) => (ch.area as string) !== 'financial')
          .map((ch) => (legacy(ch.area) ? { ...ch, area: CHALLENGE_BY_ID.get(ch.id)?.area ?? 'health' } : ch))
      })
  })
}

const OZ_PER_GLASS = 8
const WATER_UNIT_KEY = 'waterUnit'

/**
 * Water was first counted in glasses. Converts logged water and the water target to
 * ounces at 8 oz a glass, once, and records that it has been done.
 */
export async function migrateWaterToOunces() {
  await db.transaction('rw', db.fuel, db.settings, async () => {
    if (await db.settings.get(WATER_UNIT_KEY)) return
    await db.fuel.toCollection().modify((f) => {
      f.water *= OZ_PER_GLASS
    })
    const targets = (await db.settings.get(TARGETS_KEY))?.value as Targets | undefined
    if (targets?.water) await db.settings.put({ key: TARGETS_KEY, value: { ...targets, water: targets.water * OZ_PER_GLASS } })
    await db.settings.put({ key: WATER_UNIT_KEY, value: 'oz' })
  })
}

/** Brings data saved by any older version up to date. Safe to run any number of times. */
async function migrate() {
  await migrateLegacyAreas()
  await migrateWaterToOunces()
}

// Runs once each time the database opens, ahead of anything the screens ask for.
db.on('ready', migrate, true)

const uid = () => crypto.randomUUID()

export type HabitDraft = Pick<Habit, 'name' | 'area' | 'days' | 'xp'>

export async function addHabit(draft: HabitDraft) {
  // New habits go to the end of the list, after any you've reordered.
  const last = (await db.habits.toArray()).reduce((max, h) => Math.max(max, h.order), -1)
  await db.habits.add({ ...draft, id: uid(), startDate: todayKey(), order: last + 1 })
}

/** Moves a habit one place up or down in the order shown on Today. */
export async function moveHabit(id: string, delta: -1 | 1) {
  await db.transaction('rw', db.habits, async () => {
    const active = (await db.habits.toArray()).filter((h) => !h.archivedOn).sort((a, b) => a.order - b.order)
    const ids = moveInOrder(
      active.map((h) => h.id),
      id,
      delta,
    )
    await Promise.all(ids.map((hid, order) => db.habits.update(hid, { order })))
  })
}

export async function updateHabit(id: string, draft: HabitDraft) {
  await db.habits.update(id, draft)
}

/** Retiring hides a habit from now on but keeps the XP and history it earned. */
export async function retireHabit(id: string) {
  await db.habits.update(id, { archivedOn: todayKey() })
}

/** Marks something done for a date, or un-marks it. Returns whether it is now done. */
async function toggleEntry(
  kind: Entry['kind'],
  ref: { id: string; area: AreaId; xp: number },
  date: string,
): Promise<boolean> {
  return db.transaction('rw', db.entries, async () => {
    const existing = await db.entries.where('[refId+date]').equals([ref.id, date]).first()
    if (existing) {
      await db.entries.delete(existing.id)
      return false
    }
    await db.entries.add({ id: uid(), date, kind, refId: ref.id, area: ref.area, xp: ref.xp, at: Date.now() })
    return true
  })
}

export const toggleHabit = (habit: Habit, date: string) => toggleEntry('habit', habit, date)
export const toggleChallenge = (challenge: Challenge, date: string) =>
  toggleEntry('challenge', challenge, date)

// ---- daily challenges ----

async function recentChallengeIds(date: string): Promise<Set<string>> {
  const recent = await db.days.where('date').between(addDays(date, -REPEAT_GAP_DAYS), date, true, false).toArray()
  return new Set(recent.flatMap((d) => d.challenges.map((ch) => ch.id)))
}

/** Deals the day's challenges the first time the day is opened. Safe to call repeatedly. */
export async function ensureDay(date: string) {
  await db.transaction('rw', db.days, async () => {
    if (await db.days.get(date)) return
    const avoid = await recentChallengeIds(date)
    const challenges = areasForDay(date).map((area) => {
      const pick = pickChallenge(area, avoid)
      avoid.add(pick.id)
      return pick
    })
    await db.days.add({ date, challenges, swapped: false })
  })
}

/** Trades one challenge for another from the same area. One swap per day. */
export async function swapChallenge(date: string, challengeId: string) {
  await db.transaction('rw', db.days, db.entries, async () => {
    const day = await db.days.get(date)
    if (!day || day.swapped) return
    const index = day.challenges.findIndex((ch) => ch.id === challengeId)
    if (index === -1) return
    const done = await db.entries.where('[refId+date]').equals([challengeId, date]).first()
    if (done) return
    const avoid = await recentChallengeIds(date)
    day.challenges.forEach((ch) => avoid.add(ch.id))
    const challenges = [...day.challenges]
    challenges[index] = pickChallenge(day.challenges[index].area, avoid)
    await db.days.put({ ...day, challenges, swapped: true })
  })
}

// ---- journal ----

export type JournalDraft = Pick<JournalEntry, 'win' | 'miss' | 'tomorrow' | 'notes'>

/** Saves the night's entry. An entry with nothing written is removed rather than kept blank. */
export async function saveJournal(date: string, draft: JournalDraft) {
  const empty = !Object.values(draft).some((text) => text.trim())
  if (empty) await db.journal.delete(date)
  else await db.journal.put({ date, ...draft, updatedAt: Date.now() })
}

// ---- nutrition ----

export type MealDraft = Pick<Meal, 'name' | 'calories' | 'protein'>

export async function addMeal(date: string, draft: MealDraft) {
  await db.meals.add({ ...draft, id: uid(), date, at: Date.now() })
}

export async function updateMeal(id: string, draft: MealDraft) {
  // put, not update: clearing calories or protein has to actually remove the old number.
  const meal = await db.meals.get(id)
  if (meal) await db.meals.put({ id, date: meal.date, at: meal.at, ...draft })
}

export async function deleteMeal(id: string) {
  await db.meals.delete(id)
}

/** Adds or removes ounces. Reads and writes in one step so quick taps all count. */
export async function addWater(date: string, delta: number) {
  await db.transaction('rw', db.fuel, async () => {
    const current = (await db.fuel.get(date))?.water ?? 0
    await db.fuel.put({ date, water: Math.max(0, current + delta) })
  })
}

const TARGETS_KEY = 'targets'

export async function getTargets(): Promise<Targets> {
  return ((await db.settings.get(TARGETS_KEY))?.value as Targets | undefined) ?? {}
}

export async function saveTargets(targets: Targets) {
  await db.settings.put({ key: TARGETS_KEY, value: targets })
}

const REMINDERS_KEY = 'reminders'

export async function getReminders(): Promise<Reminder[]> {
  return ((await db.settings.get(REMINDERS_KEY))?.value as Reminder[] | undefined) ?? DEFAULT_REMINDERS
}

export async function saveReminders(reminders: Reminder[]) {
  await db.settings.put({ key: REMINDERS_KEY, value: reminders })
}

// ---- the game ----

/** Which stones each character has filled on the Brook. Kept in settings so backups carry it. */
export interface GameState {
  filled: Partial<Record<CharacterId, string[]>>
  /** Story battles won, by id. */
  won: string[]
  /** One per skirmish won: the Ebenezer cairn in the camp. */
  memorials: { date: string; battle: string }[]
  /** Keepsakes earned, by id. */
  keepsakes: string[]
  /** Camp buildings built, by level. */
  buildings: BuildingLevels
}

const GAME_KEY = 'game'

export async function getGame(): Promise<GameState> {
  const saved = (await db.settings.get(GAME_KEY))?.value as Partial<GameState> | undefined
  return {
    filled: { david: [startNode('david').id], ...saved?.filled },
    won: saved?.won ?? [],
    memorials: saved?.memorials ?? [],
    keepsakes: saved?.keepsakes ?? [],
    buildings: saved?.buildings ?? {},
  }
}

/**
 * Fills a node for a character, checking every rule again against the stored data.
 * Returns why it can't be filled, or null when it was.
 */
export async function placeStone(character: CharacterId, nodeId: string, level: number): Promise<string | null> {
  return db.transaction('rw', db.settings, db.entries, async () => {
    const node = GRID.byId.get(nodeId)
    if (!node) return 'That stone no longer exists.'
    const game = await getGame()
    if (!hasJoined(character, level)) return 'They haven’t joined David yet.'
    const mine = filledFor(game.filled, character)
    const paused = pausedBy(await getVacations())
    const earned = stonesEarned(await db.entries.toArray(), paused)
    const available = stonesAvailable(earned, spentStones(Object.values(game.filled).flat(), GRANTED))
    const check = canFill(node, new Set(mine), level, available)
    if (!check.ok) return check.reason
    await db.settings.put({ key: GAME_KEY, value: { ...game, filled: { ...game.filled, [character]: [...mine, nodeId] } } })
    return null
  })
}

/** Builds or upgrades a camp building, checking rank and stone. Returns why not, or null. */
export async function build(id: BuildingId, level: number): Promise<string | null> {
  return db.transaction('rw', db.settings, db.entries, db.habits, async () => {
    const building = BUILDINGS.find((b) => b.id === id)!
    const game = await getGame()
    const current = game.buildings[id] ?? 0
    if (level < building.level) return `Opens at level ${building.level}.`
    if (current >= building.cost.length) return 'Already at its highest level.'
    const entries = await db.entries.toArray()
    const camp = computeCamp({
      entries,
      habits: await db.habits.toArray(),
      doneById: groupDone(entries),
      paused: pausedBy(await getVacations()),
      today: todayKey(),
      buildings: game.buildings,
    })
    if (camp.stone < building.cost[current]) return `Needs ${building.cost[current]} stone.`
    await db.settings.put({ key: GAME_KEY, value: { ...game, buildings: { ...game.buildings, [id]: current + 1 } } })
    return null
  })
}

/**
 * Records a won battle. A story battle counts once, and finishing a chapter's battles
 * earns its keepsake. A skirmish sets one memorial stone per day.
 * Returns what was earned, for the victory screen.
 */
export async function recordVictory(
  battleId: string,
  date: string,
  chapter?: { steps: { id: string }[]; keepsake?: { id: string } },
): Promise<{ memorial: boolean; keepsake: boolean }> {
  return db.transaction('rw', db.settings, async () => {
    const game = await getGame()
    let memorial = false
    let keepsake = false
    if (!chapter) {
      memorial = !game.memorials.some((m) => m.date === date)
      if (memorial) game.memorials.push({ date, battle: battleId })
    } else if (!game.won.includes(battleId)) {
      game.won.push(battleId)
      const done = chapter.steps.every((b) => game.won.includes(b.id))
      if (done && chapter.keepsake && !game.keepsakes.includes(chapter.keepsake.id)) {
        game.keepsakes.push(chapter.keepsake.id)
        keepsake = true
      }
    }
    await db.settings.put({ key: GAME_KEY, value: game })
    return { memorial, keepsake }
  })
}

// ---- vacation ----

const VACATIONS_KEY = 'vacations'

/** Every vacation ever taken, kept so past vacation days stay paused for good. */
export async function getVacations(): Promise<Vacation[]> {
  return ((await db.settings.get(VACATIONS_KEY))?.value as Vacation[] | undefined) ?? []
}

async function saveVacations(vacations: Vacation[]) {
  const sorted = [...vacations].sort((a, b) => a.start.localeCompare(b.start))
  await db.settings.put({ key: VACATIONS_KEY, value: sorted })
}

export async function scheduleVacation(vacation: Vacation) {
  await saveVacations([...(await getVacations()), vacation])
}

/** Removes a vacation that hasn't started yet. */
export async function cancelVacation(vacation: Vacation) {
  await saveVacations((await getVacations()).filter((v) => v.start !== vacation.start))
}

/** Ends a vacation under way so today is a normal day again. */
export async function endVacationNow(vacation: Vacation, today: string) {
  const others = (await getVacations()).filter((v) => v.start !== vacation.start)
  // Started today: nothing was paused yet, so it simply goes away.
  if (vacation.start >= today) await saveVacations(others)
  else await saveVacations([...others, { start: vacation.start, end: addDays(today, -1) }])
}

// ---- backup ----

export interface Backup {
  app: 'the-cave'
  version: 1
  exportedAt: string
  habits: Habit[]
  entries: Entry[]
  // Everything below is absent in backups made before that feature existed.
  days?: Day[]
  journal?: JournalEntry[]
  meals?: Meal[]
  fuel?: FuelDay[]
  settings?: Setting[]
}

export async function exportBackup(): Promise<Backup> {
  const [habits, entries, days, journal, meals, fuel, settings] = await Promise.all([
    db.habits.toArray(),
    db.entries.toArray(),
    db.days.toArray(),
    db.journal.toArray(),
    db.meals.toArray(),
    db.fuel.toArray(),
    db.settings.toArray(),
  ])
  return {
    app: 'the-cave',
    version: 1,
    exportedAt: new Date().toISOString(),
    habits,
    entries,
    days,
    journal,
    meals,
    fuel,
    settings,
  }
}

export function parseBackup(text: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error("That file isn't a Cave backup.")
  }
  const b = data as Partial<Backup>
  if (b?.app !== 'the-cave' || !Array.isArray(b.habits) || !Array.isArray(b.entries)) {
    throw new Error("That file isn't a Cave backup.")
  }
  return b as Backup
}

/** Replaces everything on this device with the backup. */
export async function restoreBackup(backup: Backup) {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
    await db.habits.bulkAdd(backup.habits)
    await db.entries.bulkAdd(backup.entries)
    await db.days.bulkAdd(backup.days ?? [])
    await db.journal.bulkAdd(backup.journal ?? [])
    await db.meals.bulkAdd(backup.meals ?? [])
    await db.fuel.bulkAdd(backup.fuel ?? [])
    await db.settings.bulkAdd(backup.settings ?? [])
  })
  await migrate()
}

/** Settings that survive Start fresh: they're setup, not history. */
const KEPT_ON_FRESH_START = [TARGETS_KEY, REMINDERS_KEY, WATER_UNIT_KEY]

/**
 * Starts over from day one: clears completions, days and challenges, the journal,
 * meals and water, vacations and the game. Keeps habits, reminders and targets.
 */
export async function startFresh() {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all([db.entries, db.days, db.journal, db.meals, db.fuel].map((t) => t.clear()))
    await db.settings.where('key').noneOf(KEPT_ON_FRESH_START).delete()
  })
}

/** Ask the browser not to clear our data when the phone runs low on space. */
export async function requestPersistence(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
