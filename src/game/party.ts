// Who travels with David, and when. Companions join as your rank opens their chapters,
// following Scripture: Jonathan at the covenant, the others at Adullam.
import { GRID, REGIONS, startNode, type CharacterId } from './grid'

export interface Companion {
  id: CharacterId
  name: string
  /** Rank level whose chapter brings them. */
  joinLevel: number
  /** Rank level whose chapter takes them away again, if any. */
  leaveLevel?: number
  /** How many of their home region's first ring are already filled when they join. */
  startingStones: number
  note: string
}

export const COMPANIONS: Companion[] = [
  {
    id: 'jonathan',
    name: 'Jonathan',
    joinLevel: 8,
    // He stays with Saul after the arrows (1 Samuel 20). His Horesh visit and Gilboa come with those chapters.
    leaveLevel: 12,
    startingStones: 4,
    note: 'Joins at the covenant (1 Samuel 18:1–4). Leaves after the arrows (1 Samuel 20).',
  },
  { id: 'abiathar', name: 'Abiathar', joinLevel: 14, startingStones: 8, note: 'Flees to David from Nob (1 Samuel 22:20).' },
  { id: 'jashobeam', name: 'Jashobeam', joinLevel: 14, startingStones: 8, note: 'One of the Three. Joins at Adullam (our choice where Scripture is silent).' },
  { id: 'eleazar', name: 'Eleazar', joinLevel: 14, startingStones: 8, note: 'One of the Three. Joins at Adullam.' },
  { id: 'shammah', name: 'Shammah', joinLevel: 14, startingStones: 8, note: 'One of the Three. Joins at Adullam.' },
]

export const MAX_ON_FIELD = 3

/** Everyone travelling with David at a rank level, David first, in the order they joined. */
export function party(level: number): CharacterId[] {
  return [
    'david',
    ...COMPANIONS.filter((c) => level >= c.joinLevel && !(c.leaveLevel && level >= c.leaveLevel)).map((c) => c.id),
  ]
}

/** Has this character ever joined? Their path on the Brook stays theirs even after they leave. */
export function hasJoined(character: CharacterId, level: number): boolean {
  if (character === 'david') return true
  const c = COMPANIONS.find((x) => x.id === character)
  return !!c && level >= c.joinLevel
}

/**
 * The stones a character arrives with, free of charge: their starting stone, plus part
 * of their home region's first ring for companions, since they come as seasoned men.
 */
export function grantedNodes(character: CharacterId): string[] {
  const start = startNode(character).id
  const count = COMPANIONS.find((c) => c.id === character)?.startingStones ?? 0
  const region = REGIONS.find((r) => r.character === character)!.id
  const ring = GRID.nodes.filter((n) => n.id.startsWith(`${region}-1-`)).slice(0, count)
  return [start, ...ring.map((n) => n.id)]
}

export const GRANTED: ReadonlySet<string> = new Set(
  (['david', ...COMPANIONS.map((c) => c.id)] as CharacterId[]).flatMap(grantedNodes),
)

/** A character's filled stones: what they've placed, or what they arrived with. */
export function filledFor(filled: Partial<Record<CharacterId, string[]>>, character: CharacterId): string[] {
  return filled[character] ?? grantedNodes(character)
}

export function nameOf(character: CharacterId): string {
  return REGIONS.find((r) => r.character === character)!.characterName
}
