import { describe, expect, it } from 'vitest'
import { groupDone, NEVER_PAUSED, pausedBy, type HabitLike } from '../logic'
import { campBonus, computeCamp, fireState, stoneSpent, type CampInput } from './camp'

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]
const habit: HabitLike = { id: 'h1', area: 'mental', days: EVERY_DAY, startDate: '2026-11-01' }

/** Builds history: for each day, how many things were done, and whether the habit was. */
function input(days: Record<string, { count: number; habit?: boolean }>, today: string, extra: Partial<CampInput> = {}): CampInput {
  const entries = Object.entries(days).flatMap(([date, d]) => [
    ...(d.habit ? [{ date, refId: 'h1', area: 'mental' as const, xp: 10 }] : []),
    ...Array.from({ length: d.count - (d.habit ? 1 : 0) }, () => ({ date, refId: 'c', area: 'fitness' as const, xp: 10 })),
  ])
  return { entries, habits: [habit], doneById: groupDone(entries), paused: NEVER_PAUSED, today, buildings: {}, ...extra }
}

describe('the fire', () => {
  it('holds steady on ordinary days and grows on clean days', () => {
    const ordinary = computeCamp(input({ '2026-11-01': { count: 10 }, '2026-11-02': { count: 10 }, '2026-11-03': { count: 0 } }, '2026-11-03'))
    expect(ordinary.fuel).toBe(6) // start 6, +2 -2, +2 -2
    const clean = computeCamp(input({ '2026-11-01': { count: 10, habit: true }, '2026-11-02': { count: 0 } }, '2026-11-02'))
    expect(clean.fuel).toBe(10) // 6 + 2 + a cord of 4, -2 overnight
    expect(fireState(clean.fuel)).toBe('Blazing')
  })

  it('goes out after empty days, and people leave after the grace nights', () => {
    const days: Record<string, { count: number }> = { '2026-11-01': { count: 1 } }
    const camp = computeCamp(input(days, '2026-11-12'))
    expect(camp.fire).toBe('Out')
    expect(camp.nightsOut).toBeGreaterThan(3)
    expect(camp.followers).toBeLessThan(5 + 2 + 1 + 1) // some arrived early on, then some left
  })

  it('pauses on vacation', () => {
    const paused = pausedBy([{ start: '2026-11-02', end: '2026-11-20' }])
    const camp = computeCamp(input({ '2026-11-01': { count: 10 } }, '2026-11-20', { paused }))
    expect(camp.fuel).toBe(6)
  })
})

describe('materials and buildings', () => {
  it('pays stone at streak milestones', () => {
    const days = Object.fromEntries(
      Array.from({ length: 7 }, (_, i) => [`2026-11-0${i + 1}`, { count: 3 }]),
    )
    expect(computeCamp(input(days, '2026-11-07')).stoneEarned).toBe(1 + 2)
  })

  it('counts stone spent on building levels', () => {
    expect(stoneSpent({ shelters: 2, well: 1 })).toBe(2 + 4 + 2)
  })

  it('turns buildings and the fire into battle bonuses', () => {
    expect(campBonus({ armory: 1, well: 2, watchtower: 1 }, 'Burning')).toEqual({ attack: 4, health: 20, faith: 1, readDamage: true })
    expect(campBonus({}, 'Low').attack).toBe(0)
  })
})
