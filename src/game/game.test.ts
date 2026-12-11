import { describe, expect, it } from 'vitest'
import { NEVER_PAUSED, pausedBy } from '../logic'
import { canFill, GRID, REGIONS, spentStones, startNode, statTotals, type StoneCounts } from './grid'
import { stonesAvailable, stonesEarned } from './stones'

const none: StoneCounts = { health: 0, fitness: 0, mental: 0, spiritual: 0, relational: 0 }
const plenty: StoneCounts = { health: 99, fitness: 99, mental: 99, spiritual: 99, relational: 99 }

describe('the Brook grid', () => {
  it('has about 400 nodes and about 40 abilities, with unique ids', () => {
    expect(GRID.nodes.length).toBeGreaterThan(350)
    expect(GRID.nodes.length).toBeLessThan(450)
    expect(new Set(GRID.nodes.map((n) => n.id)).size).toBe(GRID.nodes.length)
    const abilities = GRID.nodes.filter((n) => n.kind === 'ability').length
    expect(abilities).toBeGreaterThanOrEqual(35)
    expect(abilities).toBeLessThanOrEqual(45)
  })
  it('gives every character a home start node', () => {
    for (const r of REGIONS) expect(startNode(r.character).region).toBe(r.id)
  })
  it('can be walked end to end from where David starts', () => {
    const seen = new Set([startNode('david').id])
    const queue = [...seen]
    while (queue.length) {
      for (const next of GRID.neighbors.get(queue.pop()!)!) {
        if (seen.has(next)) continue
        seen.add(next)
        queue.push(next)
      }
    }
    expect(seen.size).toBe(GRID.nodes.length)
  })
  it('stays on the canvas', () => {
    for (const n of GRID.nodes) {
      expect(n.x).toBeGreaterThan(20)
      expect(n.x).toBeLessThan(1580)
      expect(n.y).toBeGreaterThan(20)
      expect(n.y).toBeLessThan(1580)
    }
  })
})

describe('placing a stone', () => {
  const start = startNode('david')
  const filled = new Set([start.id])
  const neighbor = GRID.byId.get(GRID.neighbors.get(start.id)![0])!

  it('needs a filled neighbor', () => {
    const far = GRID.byId.get('brook-0')!
    expect(canFill(far, filled, 30, plenty)).toMatchObject({ ok: false })
  })
  it('needs the stones', () => {
    expect(canFill(neighbor, filled, 1, none)).toMatchObject({ ok: false })
    expect(canFill(neighbor, filled, 1, plenty)).toEqual({ ok: true })
  })
  it('respects gates', () => {
    const gate = GRID.nodes.find((n) => n.gateLevel === 8)!
    const beside = new Set(GRID.neighbors.get(gate.id))
    expect(canFill(gate, beside, 7, plenty)).toMatchObject({ ok: false })
    expect(canFill(gate, beside, 8, plenty)).toEqual({ ok: true })
  })
  it('counts spending and stats, with the start stone free', () => {
    const both = [start.id, neighbor.id]
    const spent = spentStones(both)
    expect(Object.values(spent).reduce((a, b) => a + b, 0)).toBe(neighbor.kind === 'ability' ? 3 : 1)
    if (neighbor.kind === 'stat') expect(statTotals(both)[neighbor.stat]).toBe(11)
  })
})

describe('earning stones', () => {
  const e = (date: string, area: string) => ({ date, refId: 'x', area, xp: 10 }) as const
  it('gives one per thing done, capped at 5 per area per day', () => {
    const entries = [
      ...Array.from({ length: 7 }, () => e('2026-12-01', 'fitness')),
      e('2026-12-01', 'mental'),
      e('2026-12-02', 'fitness'),
    ]
    const earned = stonesEarned(entries as never, NEVER_PAUSED)
    expect(earned.fitness).toBe(6)
    expect(earned.mental).toBe(1)
  })
  it('earns nothing on vacation days or in removed areas', () => {
    const paused = pausedBy([{ start: '2026-12-01', end: '2026-12-01' }])
    const earned = stonesEarned([e('2026-12-01', 'fitness'), e('2026-12-02', 'financial')] as never, paused)
    expect(earned.fitness).toBe(0)
    expect(Object.values(earned).every((v) => v === 0)).toBe(true)
  })
  it('never shows a negative balance', () => {
    expect(stonesAvailable({ ...none, mental: 1 }, { ...none, mental: 3 }).mental).toBe(0)
  })
})
