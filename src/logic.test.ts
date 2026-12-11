import { describe, expect, it } from 'vitest'
import {
  addDays,
  areaScore,
  bestStreak,
  dateKey,
  dayStreak,
  groupDone,
  habitRate,
  habitStreak,
  isScheduled,
  levelInfo,
  moveInOrder,
  pausedBy,
  weeklyXp,
  type HabitLike,
} from './logic'

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]
const habit = (over: Partial<HabitLike> = {}): HabitLike => ({
  id: 'h1',
  area: 'fitness',
  days: EVERY_DAY,
  startDate: '2026-01-01',
  ...over,
})

describe('dates', () => {
  it('adds days across month and year ends', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
  })
  it('formats local dates', () => {
    expect(dateKey(new Date(2026, 10, 4))).toBe('2026-11-04')
  })
})

describe('isScheduled', () => {
  it('respects weekdays, start date and retirement', () => {
    // 2026-11-14 is a Saturday
    expect(isScheduled(habit({ days: [6] }), '2026-11-14')).toBe(true)
    expect(isScheduled(habit({ days: [1] }), '2026-11-14')).toBe(false)
    expect(isScheduled(habit({ startDate: '2026-11-15' }), '2026-11-14')).toBe(false)
    expect(isScheduled(habit({ archivedOn: '2026-11-14' }), '2026-11-14')).toBe(false)
  })
})

describe('habitStreak', () => {
  const today = '2026-11-14'
  it('counts back from today', () => {
    const done = new Set(['2026-11-14', '2026-11-13', '2026-11-12'])
    expect(habitStreak(habit(), done, today)).toBe(3)
  })
  it("keeps the streak alive while today isn't done yet", () => {
    const done = new Set(['2026-11-13', '2026-11-12'])
    expect(habitStreak(habit(), done, today)).toBe(2)
  })
  it('breaks on a missed scheduled day', () => {
    const done = new Set(['2026-11-14', '2026-11-12'])
    expect(habitStreak(habit(), done, today)).toBe(1)
  })
  it('skips days the habit is not scheduled', () => {
    // Mon/Wed/Fri habit: Fri 13th, Wed 11th, Mon 9th
    const h = habit({ days: [1, 3, 5] })
    const done = new Set(['2026-11-13', '2026-11-11', '2026-11-09'])
    expect(habitStreak(h, done, today)).toBe(3)
  })
  it('stops at the start date', () => {
    const h = habit({ startDate: '2026-11-13' })
    expect(habitStreak(h, new Set(['2026-11-13', '2026-11-14']), today)).toBe(2)
  })
})

describe('dayStreak', () => {
  it('counts consecutive active days and tolerates an unfinished today', () => {
    expect(dayStreak(new Set(['2026-11-13', '2026-11-12']), '2026-11-14')).toBe(2)
    expect(dayStreak(new Set(['2026-11-14', '2026-11-13']), '2026-11-14')).toBe(2)
    expect(dayStreak(new Set(['2026-11-12']), '2026-11-14')).toBe(0)
  })
})

describe('levelInfo', () => {
  it('starts at level 1', () => {
    expect(levelInfo(0)).toMatchObject({ level: 1, into: 0, needed: 100, rank: 'Shepherd' })
  })
  it('levels up at the thresholds', () => {
    expect(levelInfo(99).level).toBe(1)
    expect(levelInfo(100)).toMatchObject({ level: 2, into: 0, needed: 150 })
    expect(levelInfo(250)).toMatchObject({ level: 3, into: 0, needed: 200, rank: 'Shepherd' })
    expect(levelInfo(450).rank).toBe('Anointed') // level 4
  })
})

describe('areaScore', () => {
  const today = '2026-11-14'
  it('is null with nothing scheduled', () => {
    expect(areaScore('mental', [habit()], new Map(), today)).toBeNull()
  })
  it('is the share of scheduled days done, ignoring an unfinished today', () => {
    const h = habit({ startDate: '2026-11-11' }) // 11, 12, 13 count; 14 pending
    const done = groupDone([
      { date: '2026-11-11', refId: 'h1', area: 'fitness', xp: 10 },
      { date: '2026-11-13', refId: 'h1', area: 'fitness', xp: 10 },
    ])
    expect(areaScore('fitness', [h], done, today)).toBe(67)
  })
  it('lets a completed challenge raise a score but never lets a skipped one lower it', () => {
    const h = habit({ area: 'mental', startDate: '2026-11-12' }) // 12 and 13 count; done on the 12th only
    const days = new Map([
      ['2026-11-13', { date: '2026-11-13', challenges: [{ id: 'men-01', area: 'mental' as const }] }],
      ['2026-11-12', { date: '2026-11-12', challenges: [{ id: 'men-02', area: 'mental' as const }] }],
    ])
    const habitOnly = groupDone([{ date: '2026-11-12', refId: 'h1', area: 'mental', xp: 20 }])
    // Both challenges skipped: same as having no challenges at all.
    expect(areaScore('mental', [h], habitOnly, today, days)).toBe(50)
    expect(areaScore('mental', [h], habitOnly, today)).toBe(50)
    // One challenge done: 2 of 3 counted items.
    const withChallenge = groupDone([
      { date: '2026-11-12', refId: 'h1', area: 'mental', xp: 20 },
      { date: '2026-11-13', refId: 'men-01', area: 'mental', xp: 30 },
    ])
    expect(areaScore('mental', [h], withChallenge, today, days)).toBe(67)
  })
  it('gives an area a score from completed challenges alone', () => {
    const days = new Map([
      ['2026-11-13', { date: '2026-11-13', challenges: [{ id: 'men-01', area: 'mental' as const }] }],
      ['2026-11-12', { date: '2026-11-12', challenges: [{ id: 'men-02', area: 'mental' as const }] }],
    ])
    const done = groupDone([{ date: '2026-11-13', refId: 'men-01', area: 'mental', xp: 30 }])
    expect(areaScore('mental', [], done, today, days)).toBe(100)
    expect(areaScore('fitness', [], done, today, days)).toBeNull()
  })
  it('counts today once it is done', () => {
    const h = habit({ startDate: '2026-11-14' })
    const done = groupDone([{ date: '2026-11-14', refId: 'h1', area: 'fitness', xp: 10 }])
    expect(areaScore('fitness', [h], done, today)).toBe(100)
  })
})

describe('bestStreak', () => {
  it('finds the longest run, not the current one', () => {
    const h = habit({ startDate: '2026-11-01' })
    const done = new Set(['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-06', '2026-11-14'])
    expect(bestStreak(h, done, '2026-11-14')).toBe(3)
  })
  it("doesn't end a run just because today isn't done yet", () => {
    const h = habit({ startDate: '2026-11-12' })
    expect(bestStreak(h, new Set(['2026-11-12', '2026-11-13']), '2026-11-14')).toBe(2)
  })
})

describe('habitRate', () => {
  it('is the share of scheduled days done', () => {
    const h = habit({ startDate: '2026-11-10' }) // 10-13 count, 14 pending
    expect(habitRate(h, new Set(['2026-11-10', '2026-11-11', '2026-11-12']), '2026-11-14')).toBe(75)
  })
})

describe('weeklyXp', () => {
  it('buckets XP into Sunday-to-Saturday weeks, oldest first', () => {
    // 2026-11-14 is a Saturday, so this week began Sunday the 8th.
    const weeks = weeklyXp(
      [
        { date: '2026-11-08', refId: 'a', area: 'fitness', xp: 10 },
        { date: '2026-11-14', refId: 'a', area: 'fitness', xp: 20 },
        { date: '2026-11-07', refId: 'a', area: 'fitness', xp: 5 },
        { date: '2026-01-01', refId: 'a', area: 'fitness', xp: 99 },
      ],
      '2026-11-14',
      2,
    )
    expect(weeks).toEqual([
      { start: '2026-11-01', end: '2026-11-07', xp: 5 },
      { start: '2026-11-08', end: '2026-11-14', xp: 30 },
    ])
  })
})

describe('vacation', () => {
  const today = '2026-11-14'
  const paused = pausedBy([{ start: '2026-11-10', end: '2026-11-14' }])

  it('freezes a habit streak instead of breaking or growing it', () => {
    const h = habit({ startDate: '2026-11-01' })
    const done = new Set(['2026-11-07', '2026-11-08', '2026-11-09', '2026-11-12'])
    expect(habitStreak(h, done, today, paused)).toBe(3)
    expect(bestStreak(h, done, today, paused)).toBe(3)
  })
  it('freezes the day streak', () => {
    expect(dayStreak(new Set(['2026-11-08', '2026-11-09']), today, paused)).toBe(2)
    expect(dayStreak(new Set(['2026-11-08', '2026-11-09']), today)).toBe(0)
  })
  it('holds an area score exactly where it was when the vacation began', () => {
    const h = habit({ startDate: '2026-09-01' })
    const done = new Set<string>()
    for (let key = '2026-09-01'; key <= '2026-11-09'; key = addDays(key, 1)) {
      if (Number(key.slice(8)) % 4 !== 0) done.add(key)
    }
    const doneById = new Map([['h1', done]])
    const before = areaScore('fitness', [h], doneById, '2026-11-09')
    expect(before).not.toBeNull()
    // Five days missed on vacation: no change.
    expect(areaScore('fitness', [h], doneById, today, undefined, paused)).toBe(before)
    // Without vacation those misses would have pulled it down.
    expect(areaScore('fitness', [h], doneById, today)).toBeLessThan(before!)
  })
})

describe('moveInOrder', () => {
  it('moves an item up or down and stops at the ends', () => {
    expect(moveInOrder(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c'])
    expect(moveInOrder(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b'])
    expect(moveInOrder(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c'])
    expect(moveInOrder(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c'])
  })
})
