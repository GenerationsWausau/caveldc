// The journey: chapters opened by rank, each with story battles and scenes, plus a daily skirmish.
// Story text paraphrases Scripture; references are given so it can be checked.
import { RANKS } from '../logic'
import type { ArtId, EnemySpec } from './battle'

export interface StoryBattle {
  id: string
  title: string
  scripture: string
  goal: 'defeat' | 'protect' | 'escape'
  intro: string
  outro: string
  enemies: EnemySpec[]
  ward?: { name: string; hp: number }
  /** Stones David must have placed on the Brook before this battle opens. */
  minStones?: number
  /** 'calm': no striking. Heroes play instead, powered by Faith, and only Faith abilities work. */
  mode?: 'calm'
  /** David fights alone, as in the text, whoever else is with him. */
  solo?: boolean
  /** Rounds before David's sling is ready, while he closes the distance. */
  slingReadyIn?: number
  /** For escapes: rounds to hold out before David gets away. */
  surviveRounds?: number
}

/** A page of a story scene. With `reveal`, each item must be tapped before moving on. */
export interface ScenePage {
  text: string
  scripture: string
  art?: ArtId
  reveal?: { label: string; response: string }[]
}

/** A chapter step told as story, for moments Scripture gives no battle. */
export interface StoryScene {
  kind: 'scene'
  id: string
  title: string
  scripture: string
  pages: ScenePage[]
  outro: string
}

export type StoryStep = (StoryBattle & { kind?: 'battle' }) | StoryScene

export interface Keepsake {
  id: string
  name: string
  scripture: string
}

export interface Chapter {
  number: number
  title: string
  rank: string
  level: number
  scripture: string
  intro: string
  steps: StoryStep[]
  keepsake?: Keepsake
}

const wolf = (n: number): EnemySpec => ({
  id: `wolf-${n}`,
  name: n === 1 ? 'Wolf' : 'Second wolf',
  art: 'wolf',
  hp: 36,
  defense: 1,
  moves: [
    { name: 'Bite', power: 12, target: 'hero' },
    { name: 'Lunge', power: 15, target: 'hero' },
  ],
})

const CHAPTER_ONE: StoryBattle[] = [
  {
    id: 'ch1-bear',
    title: 'The bear',
    scripture: '1 Samuel 17:34–35',
    goal: 'protect',
    intro: 'A bear comes down from the hills and takes hold of a lamb. David goes after it.',
    outro: 'He struck the bear and took the lamb from its mouth. The flock is safe tonight.',
    ward: { name: 'Lamb', hp: 50 },
    enemies: [
      {
        id: 'bear',
        name: 'Bear',
        art: 'bear',
        hp: 120,
        defense: 2,
        moves: [
          { name: 'Swipe', power: 18, target: 'hero' },
          { name: 'Seizes the lamb', power: 15, target: 'ward' },
          { name: 'Swipe', power: 18, target: 'hero' },
          { name: 'Maul', power: 26, target: 'hero' },
        ],
      },
    ],
  },
  {
    id: 'ch1-lion',
    minStones: 1,
    title: 'The lion',
    scripture: '1 Samuel 17:34–37',
    goal: 'protect',
    intro: 'A lion takes a lamb from the flock. When it turns on David, he does not run.',
    outro:
      'He caught the lion and struck it down. Years later he would tell Saul that the LORD who rescued him from the lion and the bear would rescue him again.',
    ward: { name: 'Lamb', hp: 50 },
    enemies: [
      {
        id: 'lion',
        name: 'Lion',
        art: 'lion',
        hp: 170,
        defense: 4,
        moves: [
          { name: 'Claw', power: 18, target: 'hero' },
          { name: 'Seizes the lamb', power: 16, target: 'ward' },
          { name: 'Claw', power: 18, target: 'hero' },
          { name: 'Claw', power: 18, target: 'hero' },
        ],
        enrageBelow: 0.5,
        enrageLine: 'The lion rises against David.',
        enragedMoves: [
          { name: 'Pounce', power: 26, target: 'hero' },
          { name: 'Claw', power: 18, target: 'hero' },
        ],
      },
    ],
  },
]

const INTROS: Record<number, { title: string; scripture: string; intro: string }> = {
  1: {
    title: 'Shepherd of Bethlehem',
    scripture: '1 Samuel 16:11; 17:34–37',
    intro:
      'Before the anointing, before Goliath, there were the fields of Bethlehem: the youngest son, alone with his father’s sheep. No one was watching. Here he learned to fight for what was entrusted to him.',
  },
  2: { title: 'The anointing', scripture: '1 Samuel 16:1–13', intro: 'Samuel comes to Jesse’s house.' },
  3: { title: 'Saul’s court', scripture: '1 Samuel 16:14–23', intro: 'The harp, and service to the king.' },
  4: { title: 'The Valley of Elah', scripture: '1 Samuel 17; 18:1–4', intro: 'Goliath, and the covenant with Jonathan.' },
  5: { title: 'Commander', scripture: '1 Samuel 18–19', intro: 'Victories, and Saul’s jealousy.' },
  6: { title: 'Flight', scripture: '1 Samuel 20–21', intro: 'Jonathan’s arrows, Nob and Gath.' },
  7: { title: 'The cave of Adullam', scripture: '1 Samuel 22', intro: 'The distressed gather to David.' },
  8: { title: 'The wilderness', scripture: '1 Samuel 23–26', intro: 'Keilah, En Gedi and Abigail.' },
  9: { title: 'Ziklag', scripture: '1 Samuel 27; 30', intro: 'Among the Philistines, and what was taken is recovered.' },
  10: { title: 'Gilboa and Hebron', scripture: '1 Samuel 31; 2 Samuel 1–3', intro: 'The lament, and a crown over Judah.' },
  11: { title: 'Jerusalem', scripture: '2 Samuel 5', intro: 'King over all Israel.' },
}

const CHAPTER_TWO: StoryStep[] = [
  {
    kind: 'scene',
    id: 'ch2-anointing',
    title: 'Samuel comes to Bethlehem',
    scripture: '1 Samuel 16:1–13',
    pages: [
      {
        art: 'samuel',
        scripture: '1 Samuel 16:1–5',
        text: 'The LORD sends Samuel to Bethlehem with a horn of oil: one of Jesse’s sons will be king. Samuel fears what Saul will do, so he comes to offer a sacrifice.',
      },
      {
        art: 'samuel',
        scripture: '1 Samuel 16:4–5',
        text: 'The elders of the town come out trembling. Has he come in peace? In peace, Samuel says, and he calls Jesse and his sons to the sacrifice.',
      },
      {
        scripture: '1 Samuel 16:6–10',
        text: 'Jesse’s sons pass before Samuel, one by one.',
        reveal: [
          {
            label: 'Eliab, the eldest',
            response: 'Surely this is the one, Samuel thinks. But the LORD says not to look at his appearance or his height. People look at the outside; the LORD looks on the heart.',
          },
          { label: 'Abinadab', response: 'The LORD has not chosen this one either.' },
          { label: 'Shammah', response: 'Nor this one.' },
          { label: 'Four more sons', response: 'Seven sons in all, and the LORD has chosen none of them.' },
        ],
      },
      {
        art: 'lamb',
        scripture: '1 Samuel 16:11',
        text: 'Are these all your sons? There is still the youngest, Jesse says. He is out keeping the sheep. Send for him, says Samuel. We will not sit down until he comes.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 16:12–13',
        text: 'David comes in from the fields. The LORD tells Samuel to rise and anoint him: this is the one. Samuel anoints him among his brothers, and the Spirit of the LORD comes on David from that day on.',
      },
    ],
    outro:
      'No one in Bethlehem had seen the years in the fields. The LORD had. The habits no one notices are the ones that shape the heart.',
  },
]

const CHAPTER_THREE: StoryStep[] = [
  {
    kind: 'scene',
    id: 'ch3-sent',
    title: 'Sent to the king',
    scripture: '1 Samuel 16:14–22',
    pages: [
      {
        art: 'saul',
        scripture: '1 Samuel 16:14–16',
        text: 'The Spirit of the LORD has left Saul, and a harmful spirit troubles him. His servants have an idea: find a man who can play the lyre, so the king will be refreshed when the darkness comes.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 16:18',
        text: 'One of them knows of someone: a son of Jesse in Bethlehem, skilled at playing, a brave man and a warrior, wise in speech, and the LORD is with him.',
      },
      {
        art: 'lamb',
        scripture: '1 Samuel 16:19–20',
        text: 'Saul sends for the boy who is with the sheep. Jesse loads a donkey with bread, a skin of wine and a young goat, and sends them with David to the king.',
      },
      {
        art: 'saul',
        scripture: '1 Samuel 16:21–22',
        text: 'Saul loves him greatly and makes him his armor-bearer. Let David stay in my service, he sends word to Jesse, for I am pleased with him.',
      },
    ],
    outro: 'The shepherd now stands in the king’s house. The fields taught him to keep watch; now he keeps watch over a troubled king.',
  },
  {
    id: 'ch3-calm',
    title: 'Calm the king',
    scripture: '1 Samuel 16:23',
    goal: 'defeat',
    mode: 'calm',
    intro: 'The darkness comes over Saul again. David takes the lyre and plays. He never raises a hand against the king.',
    outro: 'Whenever the darkness came on Saul, David played, and Saul was refreshed and well, and the harmful spirit left him.',
    enemies: [
      {
        id: 'torment',
        name: 'The king’s torment',
        art: 'saul',
        hp: 90,
        defense: 0,
        calmed: 'The darkness lifts. Saul is at rest.',
        moves: [
          { name: 'Darkness presses in', power: 14, target: 'hero' },
          { name: 'The king broods', power: 10, target: 'hero' },
          { name: 'Restless anger', power: 16, target: 'hero' },
        ],
      },
    ],
  },
]

const CHAPTER_FOUR: StoryStep[] = [
  {
    kind: 'scene',
    id: 'ch4-valley',
    title: 'To the Valley of Elah',
    scripture: '1 Samuel 17:1–40',
    pages: [
      {
        art: 'goliath',
        scripture: '1 Samuel 17:1–11',
        text: 'The Philistines camp on one hill and Israel on the other, with the Valley of Elah between them. A champion from Gath comes out, towering and clad in bronze. Choose a man to fight me, he shouts. Saul and all Israel are afraid.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 17:16–30',
        text: 'For forty days he comes out, morning and evening. Jesse sends David with grain and bread for his brothers. David hears the challenge and asks who this man is to defy the armies of the living God. Eliab is angry with him for asking.',
      },
      {
        art: 'saul',
        scripture: '1 Samuel 17:32–37',
        text: 'David tells Saul he will go. You are only a youth, Saul says. David tells him of the lion and the bear: the LORD who rescued him from them will rescue him from this Philistine. Go, says Saul, and the LORD be with you.',
      },
      {
        scripture: '1 Samuel 17:38–40',
        text: 'Saul dresses David in his own armor.',
        reveal: [
          { label: 'A bronze helmet', response: 'David puts it on.' },
          { label: 'A coat of armor', response: 'He tries to walk, but he has never tested it.' },
          { label: 'Saul’s sword', response: 'I cannot go in these, he says, and takes them all off.' },
        ],
      },
      {
        art: 'david',
        scripture: '1 Samuel 17:40',
        text: 'He takes his staff, chooses five smooth stones from the brook, puts them in his shepherd’s bag, and goes out with his sling in his hand.',
      },
    ],
    outro: 'He goes out with what the fields taught him to carry.',
  },
  {
    id: 'ch4-goliath',
    title: 'Goliath',
    scripture: '1 Samuel 17:41–51',
    goal: 'defeat',
    solo: true,
    slingReadyIn: 3,
    intro:
      'Goliath curses David by his gods. David answers that he comes in the name of the LORD of hosts: the battle is the LORD’s. Only a stone will get through that bronze, and David must get close enough to throw it.',
    outro:
      'David ran toward the battle line, slung one stone, and it sank into the giant’s forehead. Goliath fell on his face. David drew the giant’s own sword and finished it, and the Philistines fled.',
    enemies: [
      {
        id: 'goliath',
        name: 'Goliath',
        art: 'goliath',
        hp: 50,
        defense: 0,
        champion: true,
        onlySling: true,
        moves: [
          { name: 'Curses David by his gods', power: 18, target: 'hero' },
          { name: 'Strides forward', power: 12, target: 'hero' },
          { name: 'Spear like a weaver’s beam', power: 30, target: 'hero' },
        ],
      },
    ],
  },
  {
    kind: 'scene',
    id: 'ch4-covenant',
    title: 'The covenant',
    scripture: '1 Samuel 17:54–18:4',
    pages: [
      {
        art: 'david',
        scripture: '1 Samuel 17:54',
        text: 'David puts Goliath’s weapons in his tent.',
      },
      {
        art: 'jonathan',
        scripture: '1 Samuel 18:1–3',
        text: 'When David finishes speaking with Saul, the soul of Jonathan, the king’s son, is knit to the soul of David, and he loves him as his own soul. The two make a covenant.',
      },
      {
        art: 'jonathan',
        scripture: '1 Samuel 18:4',
        text: 'Jonathan takes off his robe and gives it to David, with his armor, his sword, his bow and his belt.',
      },
    ],
    outro: 'Jonathan joins David. From now on, when they fight side by side, the covenant makes them stronger.',
  },
]

const philistine = (n: number, name: string): EnemySpec => ({
  id: `philistine-${n}`,
  name,
  art: 'philistine',
  hp: 70,
  defense: 3,
  moves: [
    { name: 'Spear thrust', power: 20, target: 'hero' },
    { name: 'Shield bash', power: 14, target: 'hero' },
  ],
})

const CHAPTER_FIVE: StoryStep[] = [
  {
    id: 'ch5-raid',
    title: 'Against the Philistines',
    scripture: '1 Samuel 18:5, 30',
    goal: 'defeat',
    intro: 'Wherever Saul sends him, David succeeds. A Philistine company comes out to raid, and David and Jonathan go out against it.',
    outro: 'The raiders break and run. Whenever the Philistine commanders come out, David has more success than all of Saul’s servants.',
    enemies: [
      philistine(1, 'Philistine spearman'),
      philistine(2, 'Second spearman'),
      {
        id: 'philistine-archer',
        name: 'Philistine archer',
        art: 'archer',
        hp: 50,
        defense: 1,
        moves: [
          { name: 'Arrow', power: 18, target: 'hero' },
          { name: 'Arrow', power: 18, target: 'hero' },
          { name: 'Volley', power: 24, target: 'hero' },
        ],
      },
    ],
  },
  {
    kind: 'scene',
    id: 'ch5-song',
    title: 'The song of the women',
    scripture: '1 Samuel 18:6–16; 19:1–7',
    pages: [
      {
        art: 'david',
        scripture: '1 Samuel 18:6–7',
        text: 'As the army comes home, women come out of every town, singing and dancing with tambourines: Saul has struck down his thousands, and David his ten thousands.',
      },
      {
        art: 'saul',
        scripture: '1 Samuel 18:8–9',
        text: 'Saul is very angry. They have given David ten thousands, and me only thousands, he says. What more can he have but the kingdom? From that day on, Saul keeps a jealous eye on David.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 18:12–16',
        text: 'Saul is afraid of David, because the LORD is with him. He makes him commander of a thousand. David succeeds in everything he does, and all Israel and Judah love him.',
      },
      {
        art: 'jonathan',
        scripture: '1 Samuel 19:1–7',
        text: 'Saul tells Jonathan and his servants to kill David. Jonathan speaks well of David to his father: he has done you nothing but good. Saul listens, and for a time David is safe.',
      },
    ],
    outro: 'Success brought praise, and praise brought a king’s jealousy.',
  },
  {
    id: 'ch5-spear',
    title: 'Saul’s spear',
    scripture: '1 Samuel 18:10–11; 19:9–10',
    goal: 'escape',
    solo: true,
    surviveRounds: 3,
    intro: 'The darkness comes on Saul again while David plays. There is a spear in Saul’s hand. David will not strike back at the king. He has to get away.',
    outro: 'Saul threw the spear, meaning to pin David to the wall, but David eluded him, and the spear stuck in the wall. That night David escaped.',
    enemies: [
      {
        id: 'saul',
        name: 'Saul',
        art: 'saul',
        hp: 100,
        defense: 0,
        untouchable: true,
        moves: [
          { name: 'Watches David with jealousy', power: 8, target: 'hero' },
          { name: 'Hurls the spear', power: 28, target: 'hero' },
          { name: 'Grips the spear again', power: 8, target: 'hero' },
        ],
      },
    ],
  },
  {
    kind: 'scene',
    id: 'ch5-night',
    title: 'Escape by night',
    scripture: '1 Samuel 19:11–24',
    pages: [
      {
        art: 'david',
        scripture: '1 Samuel 19:11–17',
        text: 'Saul sends men to watch David’s house and kill him in the morning. Michal, David’s wife, lets him down through a window, and he escapes. She lays an image in the bed with goat’s hair at its head to fool the men.',
      },
      {
        art: 'samuel',
        scripture: '1 Samuel 19:18–24',
        text: 'David flees to Samuel at Ramah. Saul sends men to seize him, three times, and each time the Spirit of God comes on them and they prophesy instead. At last Saul goes himself, and the Spirit comes on him too.',
      },
    ],
    outro: 'David never lifted a hand against Saul’s men. The LORD stopped them himself.',
  },
]

const STEPS: Record<number, StoryStep[]> = {
  1: CHAPTER_ONE,
  2: CHAPTER_TWO,
  3: CHAPTER_THREE,
  4: CHAPTER_FOUR,
  5: CHAPTER_FIVE,
}

const KEEPSAKES: Record<number, Keepsake> = {
  1: { id: 'sling-staff', name: 'The sling and the shepherd’s staff', scripture: '1 Samuel 17:40' },
  2: { id: 'anointing-horn', name: 'The horn of anointing oil', scripture: '1 Samuel 16:13' },
  3: { id: 'lyre', name: 'The lyre', scripture: '1 Samuel 16:23' },
  4: { id: 'goliath-armor', name: 'Goliath’s armor', scripture: '1 Samuel 17:54' },
}

export const CHAPTERS: Chapter[] = RANKS.map(([level, rank], i) => ({
  number: i + 1,
  rank,
  level,
  ...INTROS[i + 1],
  steps: STEPS[i + 1] ?? [],
  keepsake: KEEPSAKES[i + 1],
}))

/** The day's optional skirmish, matched to the furthest chapter you've opened. */
export function skirmishFor(_chapter: number): StoryBattle {
  // shortcut: one skirmish for now; later chapters get Philistine raids and others.
  return {
    id: 'skirmish-wolves',
    title: 'Wolves at the fold',
    scripture: 'Daily skirmish',
    goal: 'defeat',
    intro: 'Two wolves circle the fold in the dark.',
    outro: 'The wolves run off into the hills. A memorial stone is set in the camp.',
    enemies: [wolf(1), wolf(2)],
  }
}
