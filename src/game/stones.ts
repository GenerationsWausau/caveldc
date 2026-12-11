// Stones are earned from real life: one per habit or challenge completed, in that
// thing's area, up to 5 per area per day. Vacation days earn nothing.
import { AREA_BY_ID, type AreaId } from '../areas'
import type { EntryLike, Paused } from '../logic'
import type { StoneCounts } from './grid'

export const STONE_CAP_PER_AREA_PER_DAY = 5

export function stonesEarned(entries: EntryLike[], paused: Paused): StoneCounts {
  const perDay = new Map<string, number>()
  for (const e of entries) {
    if (paused(e.date) || !(e.area in AREA_BY_ID)) continue
    const key = `${e.date}|${e.area}`
    perDay.set(key, (perDay.get(key) ?? 0) + 1)
  }
  const totals: StoneCounts = { health: 0, fitness: 0, mental: 0, spiritual: 0, relational: 0 }
  for (const [key, count] of perDay) {
    totals[key.split('|')[1] as AreaId] += Math.min(STONE_CAP_PER_AREA_PER_DAY, count)
  }
  return totals
}

/** Earned minus spent, never below zero (un-checking a habit can leave you owing). */
export function stonesAvailable(earned: StoneCounts, spent: StoneCounts): StoneCounts {
  const out = { ...earned }
  for (const area of Object.keys(out) as AreaId[]) out[area] = Math.max(0, earned[area] - spent[area])
  return out
}
