import { describe, expect, it } from 'vitest'
import { spentStones, startNode } from './grid'
import { grantedNodes, GRANTED, party } from './party'
import {
  attackPower,
  enemyPhase,
  heroAct,
  heroesDone,
  intentOf,
  makeDavid,
  makeEnemy,
  makeHero,
  makeWard,
  startBattle,
  type BattleState,
  type HeroAction,
} from './battle'
import { CHAPTERS, skirmishFor, type StoryBattle } from './story'

const fresh = () => makeDavid([startNode('david').id])

function setup(battleIndex: number): BattleState {
  const b = CHAPTERS[0].steps[battleIndex] as StoryBattle
  const fighters = [fresh(), ...b.enemies.map(makeEnemy)]
  if (b.ward) fighters.push(makeWard(b.ward.name, b.ward.hp))
  return startBattle(fighters, b.intro)
}

/** Plays a battle with a simple plan: sling when ready, otherwise attack. */
function autoplay(s: BattleState, plan?: (s: BattleState) => HeroAction): BattleState {
  for (let i = 0; i < 40 && s.result === 'ongoing'; i++) {
    const david = s.fighters.find((f) => f.id === 'david')!
    const target = s.fighters.find((f) => f.side === 'enemy' && f.hp > 0)!.id
    const action: HeroAction =
      plan?.(s) ?? (david.cooldowns.sling ? { kind: 'attack', target } : { kind: 'ability', id: 'sling', target })
    s = heroAct(s, 'david', action)
    if (heroesDone(s)) s = enemyPhase(s)
  }
  return s
}

describe('battles', () => {
  it('builds a fresh David from base stats', () => {
    const d = fresh()
    expect(d.maxHp).toBe(100)
    expect(attackPower(d)).toBe(20)
    expect(d.abilities).toEqual(['sling'])
  })

  it('shows each enemy’s next move in advance', () => {
    const s = setup(0)
    const bear = s.fighters.find((f) => f.id === 'bear')!
    expect(intentOf(s, bear)).toMatchObject({ move: { name: 'Swipe' }, damage: 13 })
  })

  it('halves damage when guarding', () => {
    let s = setup(0)
    s = heroAct(s, 'david', { kind: 'guard' })
    s = enemyPhase(s)
    expect(s.fighters.find((f) => f.id === 'david')!.hp).toBe(100 - 7)
  })

  it('brings the sling back three rounds later', () => {
    let s = setup(0)
    s = enemyPhase(heroAct(s, 'david', { kind: 'ability', id: 'sling', target: 'bear' }))
    expect(() => heroAct(s, 'david', { kind: 'ability', id: 'sling' })).toThrow()
    s = enemyPhase(heroAct(s, 'david', { kind: 'attack', target: 'bear' }))
    s = enemyPhase(heroAct(s, 'david', { kind: 'attack', target: 'bear' }))
    expect(() => heroAct(s, 'david', { kind: 'ability', id: 'sling', target: 'bear' })).not.toThrow()
  })

  it('lets a fresh David win chapter 1 with plain play', () => {
    expect(autoplay(setup(0)).result).toBe('won')
    expect(autoplay(setup(1)).result).toBe('won')
  })

  it('loses a protect battle when the lamb is lost', () => {
    let s = setup(0)
    s.fighters.find((f) => f.id === 'ward')!.hp = 5
    s = enemyPhase(heroAct(s, 'david', { kind: 'guard' })) // swipe at David
    s = enemyPhase(heroAct(s, 'david', { kind: 'guard' })) // seizes the lamb
    expect(s.result).toBe('lost')
  })

  it('makes the lion rise against David below half health', () => {
    let s = setup(1)
    const lion = s.fighters.find((f) => f.id === 'lion')!
    lion.hp = 90
    s = heroAct(s, 'david', { kind: 'attack', target: 'lion' })
    const after = s.fighters.find((f) => f.id === 'lion')!
    expect(after.enraged).toBe(true)
    expect(intentOf(s, after)!.move.name).toBe('Pounce')
  })

  it('wins the daily skirmish against two wolves', () => {
    const b = skirmishFor(1)
    expect(autoplay(startBattle([fresh(), ...b.enemies.map(makeEnemy)], b.intro)).result).toBe('won')
  })

  it('makes an enemy lose its turn after feigned madness', () => {
    const d = fresh()
    d.abilities.push('feigned-madness')
    let s = startBattle([d, makeEnemy(skirmishFor(1).enemies[0])], '')
    s = heroAct(s, 'david', { kind: 'ability', id: 'feigned-madness', target: 'wolf-1' })
    s = enemyPhase(s)
    expect(s.fighters.find((f) => f.id === 'david')!.hp).toBe(100)
  })
})

describe('companions in battle', () => {
  const wolfSpec = skirmishFor(1).enemies[0]

  it('lets Shammah draw every blow to himself', () => {
    const david = fresh()
    const shammah = makeHero('shammah', 'Shammah', [startNode('shammah').id])
    shammah.hp = 150 // healthier than David, so the wolf would normally pick David
    let s = startBattle([david, shammah, makeEnemy(wolfSpec)], '')
    s = heroAct(s, 'shammah', { kind: 'ability', id: 'hold-field' })
    expect(intentOf(s, s.fighters.find((f) => f.id === 'wolf-1')!)!.target.id).toBe('shammah')
  })

  it('lets Jashobeam strike every enemy at once', () => {
    let s = startBattle([makeHero('jashobeam', 'Jashobeam', []), ...skirmishFor(1).enemies.map(makeEnemy)], '')
    s = heroAct(s, 'jashobeam', { kind: 'ability', id: 'raised-spear' })
    expect(s.fighters.filter((f) => f.side === 'enemy').every((e) => e.hp < e.maxHp)).toBe(true)
  })

  it('swaps a reserve in, using the turn', () => {
    const reserve = makeHero('eleazar', 'Eleazar', [])
    reserve.reserve = true
    let s = startBattle([fresh(), reserve, makeEnemy(wolfSpec)], '')
    s = heroAct(s, 'david', { kind: 'swap', with: 'eleazar' })
    expect(s.fighters.find((f) => f.id === 'david')!.reserve).toBe(true)
    expect(s.fighters.find((f) => f.id === 'eleazar')!.reserve).toBe(false)
    expect(heroesDone(s)).toBe(true)
  })
})

describe('the party', () => {
  it('follows the story: Jonathan comes and goes, the others join at Adullam', () => {
    expect(party(1)).toEqual(['david'])
    expect(party(8)).toEqual(['david', 'jonathan'])
    expect(party(12)).toEqual(['david'])
    expect(party(14)).toEqual(['david', 'abiathar', 'jashobeam', 'eleazar', 'shammah'])
  })
  it('gives companions free starting stones that cost nothing', () => {
    const granted = grantedNodes('jashobeam')
    expect(granted).toHaveLength(9)
    expect(Object.values(spentStones(granted, GRANTED)).every((v) => v === 0)).toBe(true)
  })
})

describe('chapter 2', () => {
  it('is told as a scene, with every brother to be seen before David comes', () => {
    const [step] = CHAPTERS[1].steps
    expect(step.kind).toBe('scene')
    if (step.kind !== 'scene') return
    expect(step.pages.some((p) => p.reveal?.length === 4)).toBe(true)
    expect(CHAPTERS[1].keepsake?.id).toBe('anointing-horn')
  })
  it('keeps every step id unique across chapters', () => {
    const ids = CHAPTERS.flatMap((c) => c.steps.map((s) => s.id))
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('chapter 3', () => {
  const calm = CHAPTERS[2].steps.find((s) => s.id === 'ch3-calm') as StoryBattle
  const start = () => startBattle([{ ...fresh(), calm: true }, ...calm.enemies.map(makeEnemy)], calm.intro)

  it('lets David calm the king by playing, powered by Faith', () => {
    let s = start()
    for (let i = 0; i < 20 && s.result === 'ongoing'; i++) {
      s = heroAct(s, 'david', { kind: 'attack', target: 'torment' })
      if (heroesDone(s)) s = enemyPhase(s)
    }
    expect(s.result).toBe('won')
    expect(s.log.some((l) => l.includes('The darkness lifts'))).toBe(true)
  })

  it('refuses the sling: David never strikes the king', () => {
    expect(() => heroAct(start(), 'david', { kind: 'ability', id: 'sling', target: 'torment' })).toThrow()
  })
})

describe('chapter 4', () => {
  const goliath = CHAPTERS[3].steps.find((s) => s.id === 'ch4-goliath') as StoryBattle
  const start = () => startBattle([{ ...fresh(), cooldowns: { sling: goliath.slingReadyIn } }, ...goliath.enemies.map(makeEnemy)], goliath.intro)

  it('lets nothing but a sling stone through Goliath’s bronze', () => {
    const s = heroAct(start(), 'david', { kind: 'attack', target: 'goliath' })
    expect(s.fighters.find((f) => f.id === 'goliath')!.hp).toBe(49)
    expect(s.log.at(-1)).toContain('glances off the bronze')
  })

  it('makes David wait for the sling, then fells Goliath with one stone', () => {
    let s = start()
    expect(() => heroAct(s, 'david', { kind: 'ability', id: 'sling', target: 'goliath' })).toThrow()
    for (let i = 0; i < 3; i++) s = enemyPhase(heroAct(s, 'david', { kind: 'guard' }))
    s = heroAct(s, 'david', { kind: 'ability', id: 'sling', target: 'goliath' })
    expect(s.result).toBe('won')
  })
})

describe('chapter 5', () => {
  const step = (id: string) => CHAPTERS[4].steps.find((s) => s.id === id) as StoryBattle

  it('lets David and Jonathan beat the raiding party', () => {
    const raid = step('ch5-raid')
    const jonathan = makeHero('jonathan', 'Jonathan', grantedNodes('jonathan'))
    let s = startBattle([fresh(), jonathan, ...raid.enemies.map(makeEnemy)], raid.intro)
    for (let i = 0; i < 40 && s.result === 'ongoing'; i++) {
      for (const id of ['david', 'jonathan']) {
        const hero = s.fighters.find((f) => f.id === id)!
        if (hero.hp === 0 || hero.acted || s.result !== 'ongoing') continue
        const target = s.fighters.find((f) => f.side === 'enemy' && f.hp > 0)!.id
        const sig = id === 'david' ? 'sling' : 'covenant'
        s = heroAct(s, id, hero.cooldowns[sig] ? { kind: 'attack', target } : { kind: 'ability', id: sig, target })
      }
      if (heroesDone(s)) s = enemyPhase(s)
    }
    expect(s.result).toBe('won')
  })

  it('wins the spear escape by holding out, and never lets David strike Saul', () => {
    const spear = step('ch5-spear')
    let s = startBattle([fresh(), ...spear.enemies.map(makeEnemy)], spear.intro, spear.surviveRounds)
    expect(() => heroAct(s, 'david', { kind: 'attack', target: 'saul' })).toThrow(/LORD’s anointed/)
    expect(() => heroAct(s, 'david', { kind: 'ability', id: 'sling', target: 'saul' })).toThrow()
    for (let i = 0; i < 3; i++) s = enemyPhase(heroAct(s, 'david', { kind: 'guard' }))
    expect(s.result).toBe('won')
  })
})

describe('chapter 6', () => {
  const gath = CHAPTERS[5].steps.find((s) => s.id === 'ch6-gath') as StoryBattle
  const david = () => ({ ...fresh(), abilities: [...fresh().abilities, ...gath.grant!] })
  const begin = () => startBattle([david(), ...gath.enemies.map(makeEnemy)], gath.intro, gath.surviveRounds)

  it('is lost by dodging alone', () => {
    let s = begin()
    for (let i = 0; i < 3 && s.result === 'ongoing'; i++) s = enemyPhase(heroAct(s, 'david', { kind: 'guard' }))
    expect(s.result).toBe('lost')
  })

  it('is won by feigning madness before they seize him', () => {
    let s = enemyPhase(heroAct(begin(), 'david', { kind: 'ability', id: 'feigned-madness', target: 'achish' }))
    s = enemyPhase(heroAct(s, 'david', { kind: 'guard' }))
    s = enemyPhase(heroAct(s, 'david', { kind: 'guard' }))
    expect(s.result).toBe('won')
    expect(() => heroAct(begin(), 'david', { kind: 'attack', target: 'achish' })).toThrow()
  })
})

describe('chapter 7', () => {
  const water = CHAPTERS[6].steps.find((s) => s.id === 'ch7-water') as StoryBattle

  it('sends the three without David, and they get back with the water', () => {
    const three = water.cast!.map((c) => makeHero(c, c, grantedNodes(c)))
    let s = startBattle([...three, ...water.enemies.map(makeEnemy)], water.intro, water.surviveRounds)
    expect(s.fighters.some((f) => f.id === 'david')).toBe(false)
    for (let i = 0; i < 10 && s.result === 'ongoing'; i++) {
      for (const hero of three) {
        const h = s.fighters.find((f) => f.id === hero.id)!
        if (h.hp === 0 || h.acted || s.result !== 'ongoing') continue
        const target = s.fighters.find((f) => f.side === 'enemy' && f.hp > 0)?.id
        if (!target) break
        const sig = h.abilities[0]
        s = heroAct(s, h.id, h.cooldowns[sig] ? { kind: 'attack', target } : { kind: 'ability', id: sig, target })
      }
      if (s.result === 'ongoing' && heroesDone(s)) s = enemyPhase(s)
    }
    expect(s.result).toBe('won')
    expect(s.log.at(-1)).not.toMatch(/David/)
  })
})

describe('chapter 8', () => {
  const steps = CHAPTERS[7].steps
  const keilah = steps.find((s) => s.id === 'ch8-keilah') as StoryBattle
  const maon = steps.find((s) => s.id === 'ch8-maon') as StoryBattle
  /** The chapter's party, the first three on the field and the rest in reserve. */
  const team = () =>
    party(CHAPTERS[7].level).map((c, i) => ({ ...makeHero(c, c, grantedNodes(c)), reserve: i >= 3 }))

  /** Each hero on the field takes the action the plan gives, then the enemy moves. */
  function play(s: BattleState, plan: (s: BattleState, id: string) => HeroAction): BattleState {
    for (let i = 0; i < 12 && s.result === 'ongoing'; i++) {
      for (const h of s.fighters.filter((f) => f.side === 'hero' && !f.reserve && f.hp > 0)) {
        if (s.result !== 'ongoing') break
        s = heroAct(s, h.id, plan(s, h.id))
      }
      if (s.result === 'ongoing' && heroesDone(s)) s = enemyPhase(s)
    }
    return s
  }

  it('saves Keilah by attacking', () => {
    const s = play(startBattle([...team(), ...keilah.enemies.map(makeEnemy)], keilah.intro), (s) => ({
      kind: 'attack',
      target: s.fighters.find((f) => f.side === 'enemy' && f.hp > 0)!.id,
    }))
    expect(s.result).toBe('won')
  })

  it('at Maon, no one may be struck, and holding together gets them away', () => {
    const begin = () => startBattle([...team(), ...maon.enemies.map(makeEnemy)], maon.intro, maon.surviveRounds)
    expect(() => heroAct(begin(), 'david', { kind: 'attack', target: 'sauls-men-1' })).toThrow()
    const s = play(begin(), (s, id) => {
      const h = s.fighters.find((f) => f.id === id)!
      if (id === 'abiathar' && !h.cooldowns.inquire) return { kind: 'ability', id: 'inquire' }
      return { kind: 'guard' }
    })
    expect(s.result).toBe('won')
  })
})

describe('chapter 9', () => {
  const recover = CHAPTERS[8].steps.find((s) => s.id === 'ch9-recover') as StoryBattle

  it('brings the captives home', () => {
    const team = party(CHAPTERS[8].level).map((c, i) => ({ ...makeHero(c, c, grantedNodes(c)), reserve: i >= 3 }))
    let s = startBattle(
      [...team, ...recover.enemies.map(makeEnemy), makeWard(recover.ward!.name, recover.ward!.hp, recover.ward!.art)],
      recover.intro,
    )
    for (let i = 0; i < 12 && s.result === 'ongoing'; i++) {
      for (const h of s.fighters.filter((f) => f.side === 'hero' && !f.reserve && f.hp > 0)) {
        if (s.result !== 'ongoing') break
        s = heroAct(s, h.id, { kind: 'attack', target: s.fighters.find((f) => f.side === 'enemy' && f.hp > 0)!.id })
      }
      if (s.result === 'ongoing' && heroesDone(s)) s = enemyPhase(s)
    }
    expect(s.result).toBe('won')
    expect(s.fighters.find((f) => f.id === 'ward')!.art).toBe('abigail')
  })
})
