// Turn-based battles. Your side acts, then the enemy side. No randomness, so every
// fight can be read and planned: enemies always show their next move.
// Pure functions: each takes a battle state and returns a new one.
import { NO_BONUS, type CampBonus } from './camp'
import { GRID, statTotals, type Stat } from './grid'

export type AbilityId =
  | 'sling'
  | 'prayer-healing'
  | 'psalm-refuge'
  | 'strengthened'
  | 'feigned-madness'
  | 'ambush'
  | 'scout'
  | 'cover'
  | 'water-bethlehem'
  | 'rally'
  | 'michmash'
  | 'shield-wall'
  | 'bow-volley'
  | 'second-wind'
  | 'stand-firm'
  | 'night-march'
  | 'covenant'
  | 'inquire'
  | 'raised-spear'
  | 'hand-sword'
  | 'hold-field'

export type AbilityTarget = 'enemy' | 'ally' | 'self' | 'team' | 'all-enemies'

export interface Ability {
  id: AbilityId
  name: string
  stat: Stat
  cooldown: number
  target: AbilityTarget
  description: string
}

export const ABILITIES: Record<AbilityId, Ability> = {
  sling: { id: 'sling', name: 'Sling Stone', stat: 'strength', cooldown: 3, target: 'enemy', description: 'A heavy strike, extra strong against champions.' },
  'prayer-healing': { id: 'prayer-healing', name: 'Prayer for healing', stat: 'faith', cooldown: 3, target: 'ally', description: 'The LORD restores health to one ally.' },
  'psalm-refuge': { id: 'psalm-refuge', name: 'Psalm of refuge', stat: 'faith', cooldown: 4, target: 'team', description: 'Your side takes half damage this round.' },
  strengthened: { id: 'strengthened', name: 'Strengthened in the LORD', stat: 'faith', cooldown: 5, target: 'self', description: 'Recover a large part of your health.' },
  'feigned-madness': { id: 'feigned-madness', name: 'Feigned madness', stat: 'wisdom', cooldown: 5, target: 'enemy', description: 'The enemy loses its next turn.' },
  ambush: { id: 'ambush', name: 'Ambush', stat: 'wisdom', cooldown: 3, target: 'enemy', description: 'A strong strike that ignores defense.' },
  scout: { id: 'scout', name: 'Scout ahead', stat: 'wisdom', cooldown: 4, target: 'enemy', description: 'The enemy takes extra damage for two rounds.' },
  cover: { id: 'cover', name: 'Cover a friend', stat: 'loyalty', cooldown: 3, target: 'ally', description: 'Take this round’s attacks meant for an ally.' },
  'water-bethlehem': { id: 'water-bethlehem', name: 'Water from Bethlehem', stat: 'loyalty', cooldown: 6, target: 'team', description: 'Heals your side and strengthens it for two rounds.' },
  rally: { id: 'rally', name: 'Rally the men', stat: 'loyalty', cooldown: 4, target: 'team', description: 'Your side hits harder for two rounds.' },
  michmash: { id: 'michmash', name: 'Michmash charge', stat: 'strength', cooldown: 3, target: 'enemy', description: 'Stronger the more enemies you face.' },
  'shield-wall': { id: 'shield-wall', name: 'Shield wall', stat: 'strength', cooldown: 4, target: 'team', description: 'Your whole side guards this round.' },
  'bow-volley': { id: 'bow-volley', name: 'Bow volley', stat: 'strength', cooldown: 3, target: 'all-enemies', description: 'Strikes every enemy.' },
  'second-wind': { id: 'second-wind', name: 'Second wind', stat: 'endurance', cooldown: 4, target: 'self', description: 'Recover some health.' },
  'stand-firm': { id: 'stand-firm', name: 'Stand firm', stat: 'endurance', cooldown: 4, target: 'self', description: 'Can’t be knocked down this round, and takes less damage.' },
  'night-march': { id: 'night-march', name: 'Night march', stat: 'endurance', cooldown: 6, target: 'self', description: 'Take less damage for three rounds.' },
  covenant: { id: 'covenant', name: 'Covenant', stat: 'loyalty', cooldown: 4, target: 'team', description: 'Jonathan shields David this round, and both strike harder for two rounds.' },
  inquire: { id: 'inquire', name: 'Inquire of the LORD', stat: 'faith', cooldown: 4, target: 'team', description: 'Reveals the enemy’s blows and blesses your side: less damage this round, and some health back.' },
  'raised-spear': { id: 'raised-spear', name: 'Raised Spear', stat: 'strength', cooldown: 3, target: 'all-enemies', description: 'Strikes every enemy at once.' },
  'hand-sword': { id: 'hand-sword', name: 'Hand to the Sword', stat: 'strength', cooldown: 4, target: 'self', description: 'For three rounds, his attacks hit much harder and he can’t be stopped.' },
  'hold-field': { id: 'hold-field', name: 'Hold the Field', stat: 'endurance', cooldown: 3, target: 'self', description: 'Draws every enemy attack to himself this round, taking less damage.' },
}

/** Each character's signature ability, known from the moment they join. */
export const SIGNATURE: Record<string, AbilityId> = {
  david: 'sling',
  jonathan: 'covenant',
  abiathar: 'inquire',
  jashobeam: 'raised-spear',
  eleazar: 'hand-sword',
  shammah: 'hold-field',
}

/** Grid ability names to the abilities they teach. Unwritten ones teach nothing yet. */
const ABILITY_BY_NAME = new Map(Object.values(ABILITIES).map((a) => [a.name, a.id]))

export type ArtId = 'david' | 'samuel' | 'saul' | 'goliath' | 'philistine' | 'archer' | 'jonathan' | 'abiathar' | 'jashobeam' | 'eleazar' | 'shammah' | 'bear' | 'lion' | 'wolf' | 'lamb' | 'achish' | 'ahimelech' | 'soldier' | 'abigail' | 'amalekite'

export interface EnemyMove {
  name: string
  power: number
  /** 'ward' means the one you're protecting, if there is one. */
  target: 'hero' | 'ward'
}

export interface Fighter {
  id: string
  name: string
  side: 'hero' | 'enemy' | 'ward'
  art: ArtId
  maxHp: number
  hp: number
  strength: number
  defense: number
  wisdom: number
  faith: number
  loyalty: number
  abilities: AbilityId[]
  cooldowns: Partial<Record<AbilityId, number>>
  acted: boolean
  guarding: boolean
  /** Waiting off the field; swapped in when needed. */
  reserve?: boolean
  /** In a calming encounter: plays music (powered by Faith) instead of striking. */
  calm?: boolean
  /** Extra attack from the camp: the armory and a strong fire. */
  bonusAttack?: number
  /** Multiplier on healing, from the altar. */
  faithBoost?: number
  champion?: boolean
  moves?: EnemyMove[]
  enragedMoves?: EnemyMove[]
  /** Share of max health below which the enemy turns fierce. */
  enrageBelow?: number
  enrageLine?: string
  /** For calming encounters: the line shown when it lifts, instead of 'defeated'. */
  calmed?: string
  /** Armored so that only a sling stone gets through, like Goliath in bronze. */
  onlySling?: boolean
  /** Never to be struck: David will not raise his hand against Saul. */
  untouchable?: boolean
  enraged?: boolean
  moveIndex?: number
  effects: {
    refuge?: number
    rally?: number
    marked?: number
    standFirm?: number
    nightMarch?: number
    skip?: boolean
    coveredBy?: string
    taunt?: number
    fury?: number
    revealed?: number
  }
}

export interface BattleState {
  fighters: Fighter[]
  round: number
  log: string[]
  result: 'ongoing' | 'won' | 'lost'
  /** Fighters struck by the last action, so the screen can shake them. */
  lastHits: string[]
  /** For escapes: the battle is won by holding out this many rounds. */
  escapeAfter?: number
}

export type HeroAction =
  | { kind: 'attack'; target: string }
  | { kind: 'guard' }
  | { kind: 'ability'; id: AbilityId; target?: string }
  | { kind: 'swap'; with: string }

// ---- building fighters ----

const base = (f: Omit<Fighter, 'cooldowns' | 'acted' | 'guarding' | 'effects' | 'hp'>): Fighter => ({
  ...f,
  hp: f.maxHp,
  cooldowns: {},
  acted: false,
  guarding: false,
  effects: {},
})

/** David, from the stones he has filled on the Brook. */
export function makeDavid(filled: string[], camp: CampBonus = NO_BONUS): Fighter {
  return makeHero('david', 'David', filled, camp)
}

/** Any hero, from the stones they have filled on the Brook. */
export function makeHero(id: string, name: string, filled: string[], camp: CampBonus = NO_BONUS): Fighter {
  const s = statTotals(filled)
  const learned = filled
    .map((id) => GRID.byId.get(id))
    .flatMap((n) => (n?.kind === 'ability' && n.name ? [ABILITY_BY_NAME.get(n.name)] : []))
    .filter((a): a is AbilityId => !!a)
  const hero = base({
    id,
    name,
    side: 'hero',
    art: id as ArtId,
    maxHp: 50 + 5 * s.endurance + camp.health,
    strength: s.strength,
    defense: Math.floor(s.endurance / 2),
    wisdom: s.wisdom,
    faith: s.faith,
    loyalty: s.loyalty,
    abilities: [...new Set([SIGNATURE[id], ...learned])],
  })
  return { ...hero, bonusAttack: camp.attack, faithBoost: camp.faith }
}

export interface EnemySpec {
  id: string
  name: string
  art: ArtId
  hp: number
  defense: number
  moves: EnemyMove[]
  enragedMoves?: EnemyMove[]
  enrageBelow?: number
  enrageLine?: string
  calmed?: string
  onlySling?: boolean
  untouchable?: boolean
  champion?: boolean
}

export function makeEnemy(spec: EnemySpec): Fighter {
  return base({
    ...spec,
    side: 'enemy',
    maxHp: spec.hp,
    strength: 0,
    wisdom: 0,
    faith: 0,
    loyalty: 0,
    abilities: [],
    moveIndex: 0,
  })
}

export function makeWard(name: string, hp: number, art: ArtId = 'lamb'): Fighter {
  return base({ id: 'ward', name, side: 'ward', art, maxHp: hp, strength: 0, defense: 0, wisdom: 0, faith: 0, loyalty: 0, abilities: [] })
}

export function startBattle(fighters: Fighter[], opening: string, escapeAfter?: number): BattleState {
  return { fighters, round: 1, log: [opening], result: 'ongoing', lastHits: [], escapeAfter }
}

/** Abilities that strike an enemy: none of them may be turned on someone untouchable. */
export const STRIKES: ReadonlySet<AbilityId> = new Set(['sling', 'ambush', 'michmash', 'bow-volley', 'raised-spear'])

// ---- reading the state ----

const alive = (f: Fighter) => f.hp > 0
export const heroes = (s: BattleState) => s.fighters.filter((f) => f.side === 'hero')
/** Heroes in the fight right now, not waiting in reserve. */
export const onField = (s: BattleState) => heroes(s).filter((f) => !f.reserve)
export const reserves = (s: BattleState) => heroes(s).filter((f) => f.reserve)
export const enemies = (s: BattleState) => s.fighters.filter((f) => f.side === 'enemy')
export const ward = (s: BattleState) => s.fighters.find((f) => f.side === 'ward')
const byId = (s: BattleState, id: string) => s.fighters.find((f) => f.id === id)

/** Turns an ability needs to come back, shortened by Wisdom. */
export function cooldownFor(hero: Fighter, id: AbilityId): number {
  return Math.max(1, ABILITIES[id].cooldown - Math.floor((hero.wisdom - 10) / 5))
}

export function attackPower(hero: Fighter): number {
  if (hero.calm) return Math.round(2 * hero.faith * (hero.faithBoost ?? 1))
  return Math.round(
    (2 * hero.strength + (hero.bonusAttack ?? 0)) * (hero.effects.rally ? 1.3 : 1) * (hero.effects.fury ? 1.4 : 1),
  )
}

function damageTo(target: Fighter, power: number, ignoreDefense = false, sling = false): number {
  if (target.onlySling && !sling) return 1 // it glances off the bronze
  const raw = power * (target.effects.marked ? 1.3 : 1) - (ignoreDefense ? 0 : target.defense)
  return Math.max(1, Math.round(raw))
}

const glanceNote = (target: Fighter, sling = false) => (target.onlySling && !sling ? ' It glances off the bronze.' : '')

/** The move an enemy will make next, and at whom: shown to the player in advance. */
export function intentOf(s: BattleState, enemy: Fighter): { move: EnemyMove; target: Fighter; damage: number } | null {
  if (!alive(enemy) || !enemy.moves) return null
  const list = enemy.enraged && enemy.enragedMoves ? enemy.enragedMoves : enemy.moves
  const move = list[(enemy.moveIndex ?? 0) % list.length]
  const w = ward(s)
  const taunter = onField(s).find((h) => alive(h) && h.effects.taunt)
  let target =
    taunter ??
    (move.target === 'ward' && w && alive(w) ? w : [...onField(s)].filter(alive).sort((a, b) => a.hp - b.hp)[0])
  if (!target) return null
  const coverer = target.effects.coveredBy && byId(s, target.effects.coveredBy)
  if (coverer && alive(coverer)) target = coverer
  return { move, target, damage: incoming(target, move.power) }
}

function incoming(target: Fighter, power: number): number {
  let dmg = Math.max(1, power - target.defense)
  if (target.guarding) dmg *= 0.5
  if (target.effects.refuge) dmg *= 0.5
  if (target.effects.standFirm) dmg *= 0.75
  if (target.effects.nightMarch) dmg *= 0.8
  if (target.effects.taunt) dmg *= 0.75
  return Math.max(1, Math.round(dmg))
}

// ---- acting ----

function hurtEnemy(s: BattleState, enemy: Fighter, dmg: number) {
  enemy.hp = Math.max(0, enemy.hp - dmg)
  s.lastHits.push(enemy.id)
  if (enemy.hp === 0) {
    s.log.push(enemy.calmed ? `${enemy.calmed}` : `${enemy.name} is defeated.`)
    return
  }
  if (enemy.enrageBelow && !enemy.enraged && enemy.hp < enemy.maxHp * enemy.enrageBelow) {
    enemy.enraged = true
    enemy.moveIndex = 0
    if (enemy.enrageLine) s.log.push(enemy.enrageLine)
  }
}

function heal(s: BattleState, f: Fighter, amount: number) {
  const before = f.hp
  f.hp = Math.min(f.maxHp, f.hp + Math.round(amount))
  if (f.hp > before) s.log.push(`${f.name} recovers ${f.hp - before}.`)
}

/** Checks a hero may take an action now. Returns a reason when not. */
export function actionProblem(s: BattleState, heroId: string, action: HeroAction): string | null {
  const hero = byId(s, heroId)
  if (!hero || hero.side !== 'hero' || !alive(hero) || hero.reserve) return 'They can’t act.'
  if (s.result !== 'ongoing') return 'The battle is over.'
  if (hero.acted) return 'Already acted this round.'
  if (action.kind === 'ability') {
    if (!hero.abilities.includes(action.id)) return 'Not learned yet.'
    if ((hero.cooldowns[action.id] ?? 0) > 0) return 'Not ready yet.'
    if (hero.calm && ABILITIES[action.id].stat !== 'faith') return 'Only Faith helps here.'
  }
  const struck = action.kind === 'attack' || (action.kind === 'ability' && STRIKES.has(action.id))
  if (struck && enemies(s).some((e) => alive(e) && e.untouchable)) {
    return 'David will not raise his hand against the LORD’s anointed.'
  }
  if (action.kind === 'swap') {
    const other = byId(s, action.with)
    if (!other || !other.reserve || !alive(other)) return 'No one to swap in.'
  }
  return null
}

export function heroAct(prev: BattleState, heroId: string, action: HeroAction): BattleState {
  const problem = actionProblem(prev, heroId, action)
  if (problem) throw new Error(problem)
  const s: BattleState = structuredClone(prev)
  s.lastHits = []
  const hero = byId(s, heroId)!
  const pickEnemy = (id?: string) => {
    const chosen = id && byId(s, id)
    return chosen && chosen.side === 'enemy' && alive(chosen) ? chosen : enemies(s).find(alive)!
  }
  const pickAlly = (id?: string) => {
    const chosen = id && byId(s, id)
    return chosen && chosen.side !== 'enemy' && alive(chosen) ? chosen : hero
  }

  if (action.kind === 'attack') {
    const target = pickEnemy(action.target)
    const dmg = damageTo(target, attackPower(hero))
    s.log.push(
      hero.calm
        ? `${hero.name} plays. ${target.name} eases by ${dmg}.`
        : `${hero.name} strikes ${target.name} for ${dmg}.${glanceNote(target)}`,
    )
    hurtEnemy(s, target, dmg)
  } else if (action.kind === 'guard') {
    hero.guarding = true
    s.log.push(`${hero.name} guards.`)
  } else if (action.kind === 'swap') {
    const other = byId(s, action.with)!
    hero.reserve = true
    other.reserve = false
    other.acted = true // coming in uses this turn
    s.log.push(`${other.name} steps in for ${hero.name}.`)
  } else {
    const ability = ABILITIES[action.id]
    hero.cooldowns[action.id] = cooldownFor(hero, action.id) // a cooldown of 3 means ready again 3 rounds later
    const team = s.fighters.filter((f) => f.side !== 'enemy' && alive(f))
    s.log.push(`${hero.name}: ${ability.name}.`)
    switch (action.id) {
      case 'sling': {
        const target = pickEnemy(action.target)
        const dmg = damageTo(target, attackPower(hero) * 2 * (target.champion ? 1.5 : 1), false, true)
        s.log.push(`The stone strikes ${target.name} for ${dmg}.`)
        hurtEnemy(s, target, dmg)
        break
      }
      case 'ambush': {
        const target = pickEnemy(action.target)
        const dmg = damageTo(target, attackPower(hero) * 1.5, true)
        s.log.push(`${target.name} takes ${dmg}.${glanceNote(target)}`)
        hurtEnemy(s, target, dmg)
        break
      }
      case 'michmash': {
        const target = pickEnemy(action.target)
        const count = enemies(s).filter(alive).length
        const dmg = damageTo(target, attackPower(hero) * (0.8 + 0.4 * count))
        s.log.push(`${target.name} takes ${dmg}.${glanceNote(target)}`)
        hurtEnemy(s, target, dmg)
        break
      }
      case 'bow-volley':
        for (const e of enemies(s).filter(alive)) {
          const dmg = damageTo(e, attackPower(hero) * 0.7)
          s.log.push(`${e.name} takes ${dmg}.${glanceNote(e)}`)
          hurtEnemy(s, e, dmg)
        }
        break
      case 'scout':
        pickEnemy(action.target).effects.marked = 2
        break
      case 'feigned-madness': {
        const target = pickEnemy(action.target)
        target.effects.skip = true
        s.log.push(`${target.name} is thrown off and will lose its next turn.`)
        break
      }
      case 'prayer-healing':
        heal(s, pickAlly(action.target), (10 + 2 * hero.faith) * (hero.faithBoost ?? 1))
        break
      case 'strengthened':
        heal(s, hero, hero.maxHp * 0.4 * (hero.faithBoost ?? 1))
        break
      case 'second-wind':
        heal(s, hero, hero.maxHp * 0.3)
        break
      case 'psalm-refuge':
        for (const f of team) f.effects.refuge = 1
        break
      case 'shield-wall':
        for (const f of team) f.guarding = true
        break
      case 'rally':
        for (const f of team) if (f.side === 'hero') f.effects.rally = 2
        break
      case 'water-bethlehem':
        for (const f of team) {
          heal(s, f, 15 + hero.loyalty)
          if (f.side === 'hero') f.effects.rally = 2
        }
        break
      case 'cover': {
        const ally = pickAlly(action.target)
        if (ally !== hero) {
          ally.effects.coveredBy = hero.id
          s.log.push(`${hero.name} stands in front of ${ally.name}.`)
        }
        break
      }
      case 'stand-firm':
        hero.effects.standFirm = 1
        break
      case 'night-march':
        hero.effects.nightMarch = 3
        break
      case 'covenant': {
        const david = byId(s, 'david')
        if (david && alive(david) && !david.reserve) {
          david.effects.coveredBy = hero.id
          david.effects.rally = 2
          s.log.push(`${hero.name} stands with David.`)
        }
        hero.effects.rally = 2
        break
      }
      case 'inquire':
        for (const f of team) {
          f.effects.refuge = 1
          heal(s, f, (5 + hero.faith) * (hero.faithBoost ?? 1))
        }
        for (const e of enemies(s)) e.effects.revealed = 2
        break
      case 'raised-spear':
        for (const e of enemies(s).filter(alive)) {
          const dmg = damageTo(e, attackPower(hero))
          s.log.push(`${e.name} takes ${dmg}.${glanceNote(e)}`)
          hurtEnemy(s, e, dmg)
        }
        break
      case 'hand-sword':
        hero.effects.fury = 3
        break
      case 'hold-field':
        hero.effects.taunt = 1
        s.log.push(`${hero.name} plants his feet. Every blow will come to him.`)
        break
    }
  }
  hero.acted = true
  if (enemies(s).every((e) => !alive(e))) s.result = 'won'
  return s
}

/** True once every living hero on the field has acted and the enemy should move. */
export function heroesDone(s: BattleState): boolean {
  return s.result === 'ongoing' && onField(s).filter(alive).every((h) => h.acted)
}

export function enemyPhase(prev: BattleState): BattleState {
  const s: BattleState = structuredClone(prev)
  s.lastHits = []
  for (const enemy of enemies(s).filter(alive)) {
    if (enemy.effects.skip) {
      enemy.effects.skip = false
      s.log.push(`${enemy.name} loses its turn.`)
      continue
    }
    const intent = intentOf(s, enemy)
    if (!intent) continue
    const target = byId(s, intent.target.id)!
    let dmg = intent.damage
    if (target.effects.standFirm && target.hp - dmg < 1) dmg = target.hp - 1
    target.hp = Math.max(0, target.hp - dmg)
    s.lastHits.push(target.id)
    s.log.push(`${enemy.name}: ${intent.move.name}. ${target.name} takes ${dmg}.`)
    enemy.moveIndex = (enemy.moveIndex ?? 0) + 1
    if (target.hp === 0) s.log.push(`${target.name} falls.`)
  }
  const w = ward(s)
  if (w && !alive(w)) {
    s.result = 'lost'
    s.log.push(`The ${w.name.toLowerCase()} is lost.`)
  } else if (heroes(s).every((h) => !alive(h))) {
    s.result = 'lost'
  }
  if (s.result !== 'ongoing') return s
  // Anyone fallen on the field is replaced from the reserve.
  for (const fallen of onField(s).filter((h) => !alive(h))) {
    const fresh = reserves(s).find(alive)
    if (!fresh) break
    fallen.reserve = true
    fresh.reserve = false
    s.log.push(`${fresh.name} steps in.`)
  }
  if (s.escapeAfter && s.round >= s.escapeAfter) {
    s.result = 'won'
    s.log.push(heroes(s).some((h) => h.id === 'david') ? 'David slips away.' : 'They get away.')
    return s
  }
  // A new round: effects run down, abilities come back.
  s.round++
  for (const f of s.fighters) {
    f.acted = false
    f.guarding = false
    f.effects.coveredBy = undefined
    for (const key of ['refuge', 'rally', 'marked', 'standFirm', 'nightMarch', 'taunt', 'fury', 'revealed'] as const) {
      const left = f.effects[key]
      if (left) f.effects[key] = left - 1 || undefined
    }
    for (const id of Object.keys(f.cooldowns) as AbilityId[]) {
      const left = f.cooldowns[id]!
      f.cooldowns[id] = left > 1 ? left - 1 : undefined
    }
  }
  return s
}
