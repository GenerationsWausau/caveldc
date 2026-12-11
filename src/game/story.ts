// The journey: chapters opened by rank, each with story battles and scenes, plus a daily skirmish.
// Story text paraphrases Scripture; references are given so it can be checked.
import { RANKS } from '../logic'
import type { AbilityId, ArtId, EnemySpec } from './battle'
import type { CharacterId } from './grid'

export interface StoryBattle {
  id: string
  title: string
  scripture: string
  goal: 'defeat' | 'protect' | 'escape'
  intro: string
  outro: string
  enemies: EnemySpec[]
  ward?: { name: string; hp: number; art?: ArtId }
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
  /** Exactly who fights, when the text names a smaller band than the whole party. */
  cast?: CharacterId[]
  /** Abilities David has for this battle only, because the story gives them to him. */
  grant?: AbilityId[]
}

/** A page of a story scene. With `reveal`, each item must be tapped before moving on. */
export interface ScenePage {
  text: string
  scripture: string
  art?: ArtId
  reveal?: { label: string; response: string }[]
  /** What a tapped reveal item says, such as 'Not chosen'. Defaults to 'Seen'. */
  revealed?: string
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
  7: { title: 'The cave of Adullam', scripture: '1 Samuel 22; 2 Samuel 23:13–17', intro: 'The distressed gather to David, and three bring water from Bethlehem.' },
  8: { title: 'The wilderness', scripture: '1 Samuel 23–26', intro: 'Keilah, Jonathan’s last visit, En Gedi and Abigail.' },
  9: { title: 'Ziklag', scripture: '1 Samuel 27–30', intro: 'Among the Philistines, and what was taken is recovered.' },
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
        revealed: 'Not chosen',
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

const CHAPTER_SIX: StoryStep[] = [
  {
    kind: 'scene',
    id: 'ch6-arrows',
    title: 'Jonathan’s arrows',
    scripture: '1 Samuel 20',
    pages: [
      {
        art: 'jonathan',
        scripture: '1 Samuel 20:1–17',
        text: 'David comes to Jonathan: what have I done, that your father wants my life? They make a plan for the new moon feast. If Saul is angry that David is missing, David will know. Jonathan swears the covenant again, and asks David to keep faithful love with his house forever.',
      },
      {
        art: 'saul',
        scripture: '1 Samuel 20:30–33',
        text: 'At the feast, Saul’s anger blazes against Jonathan. As long as the son of Jesse lives, he says, your kingdom will not stand. Saul hurls his spear at his own son. Now Jonathan knows.',
      },
      {
        art: 'jonathan',
        scripture: '1 Samuel 20:35–42',
        text: 'In the morning Jonathan goes out to the field with a boy and shoots: isn’t the arrow beyond you? That was the sign. He sends the boy back to town, and the two friends kiss and weep, David the more. Go in peace, Jonathan says. The LORD is between you and me, and our children, forever.',
        reveal: [
          { label: 'The arrow is beyond', response: 'David must go.' },
          { label: 'Go in peace', response: 'Jonathan goes back to the city. David goes out alone.' },
        ],
      },
    ],
    outro: 'Jonathan leaves the team here. The covenant does not end; his story is not over.',
  },
  {
    kind: 'scene',
    id: 'ch6-nob',
    title: 'Nob',
    scripture: '1 Samuel 21:1–9; 22:22',
    pages: [
      {
        art: 'ahimelech',
        scripture: '1 Samuel 21:1–2',
        text: 'David comes alone to Ahimelech the priest at Nob. Ahimelech trembles: why are you alone? David says the king has sent him on secret business. It is not true.',
      },
      {
        art: 'ahimelech',
        scripture: '1 Samuel 21:3–6',
        text: 'There is no ordinary bread, only the holy bread of the Presence, just taken from before the LORD. Ahimelech gives it to David.',
      },
      {
        scripture: '1 Samuel 21:7; 22:9',
        text: 'One of Saul’s servants is there that day, kept before the LORD: Doeg the Edomite, Saul’s chief herdsman. He sees everything.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 21:8–9',
        text: 'Is there a spear or sword here? Only the sword of Goliath, the Philistine you struck down in the Valley of Elah, wrapped in a cloth behind the ephod. There is none like it, David says. Give it to me.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 22:22',
        text: 'Later David will say it himself: I knew Doeg would tell Saul. I have caused the death of all your father’s house.',
      },
    ],
    outro: 'David takes Goliath’s sword, and a lie he will carry.',
  },
  {
    id: 'ch6-gath',
    title: 'The court of Achish',
    scripture: '1 Samuel 21:10–15',
    goal: 'escape',
    solo: true,
    surviveRounds: 3,
    grant: ['feigned-madness'],
    intro: 'David flees to Achish, king of Gath. The king’s servants know him at once: isn’t this the one they sang about? David is very much afraid. He will not fight here. Feigned madness may save him.',
    outro: 'David scratches on the doors of the gate and lets spit run down his beard. Do I lack madmen, says Achish, that you bring me this one? David gets away and escapes to the cave of Adullam.',
    enemies: [
      {
        id: 'achish',
        name: 'Achish and his servants',
        art: 'achish',
        hp: 100,
        defense: 0,
        untouchable: true,
        moves: [
          { name: 'They remember the song', power: 10, target: 'hero' },
          { name: 'Seize him', power: 120, target: 'hero' },
          { name: 'Seize him', power: 120, target: 'hero' },
        ],
      },
    ],
  },
]

const CHAPTER_SEVEN: StoryStep[] = [
  {
    kind: 'scene',
    id: 'ch7-cave',
    title: 'The cave',
    scripture: '1 Samuel 22:1–4',
    pages: [
      {
        art: 'david',
        scripture: '1 Samuel 22:1',
        text: 'David gets away from Gath and hides in the cave of Adullam. His brothers and all his father’s house hear of it and come down to him there.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 22:2',
        text: 'Everyone in distress, everyone in debt, everyone bitter in soul gathers to him, and he becomes their captain. About four hundred men are with him.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 22:3–4',
        text: 'David takes his father and mother to the king of Moab: let them stay with you until I know what God will do for me. They stay there while David is in the stronghold.',
      },
      {
        art: 'jashobeam',
        scripture: '2 Samuel 23:8–12',
        text: 'Mighty men come too. Jashobeam, chief of the Three, with his spear. Eleazar, whose hand clung to his sword. Shammah, who stood his ground in a field of lentils.',
      },
    ],
    outro: 'Jashobeam, Eleazar and Shammah join. Scripture doesn’t say when they first came to David; the game places them here, at the cave the water story names.',
  },
  {
    kind: 'scene',
    id: 'ch7-abiathar',
    title: 'Abiathar',
    scripture: '1 Samuel 22:6–23; 23:6',
    pages: [
      {
        art: 'saul',
        scripture: '1 Samuel 22:6–17',
        text: 'Saul sits under the tamarisk at Gibeah, spear in hand. Doeg tells him what he saw at Nob. Saul summons Ahimelech and all the priests, and orders his guards to kill them. The guards will not raise a hand against the priests of the LORD.',
      },
      {
        art: 'ahimelech',
        scripture: '1 Samuel 22:18–19',
        text: 'Doeg does it. Eighty-five men who wore the linen ephod die that day, and Nob, the town of the priests, is put to the sword.',
      },
      {
        art: 'abiathar',
        scripture: '1 Samuel 22:20–21; 23:6',
        text: 'One son of Ahimelech escapes: Abiathar. He flees to David with the ephod in his hand, and tells him what Saul has done.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 22:22–23',
        text: 'I knew that day, David says, that Doeg would tell Saul. I have caused the death of all your father’s house. Stay with me; don’t be afraid. Whoever seeks your life seeks mine. With me you will be safe.',
      },
    ],
    outro: 'Abiathar joins. Through him, David will inquire of the LORD.',
  },
  {
    id: 'ch7-water',
    title: 'Water from Bethlehem',
    scripture: '2 Samuel 23:13–16',
    goal: 'escape',
    cast: ['jashobeam', 'eleazar', 'shammah'],
    surviveRounds: 4,
    intro: 'It is harvest time. A Philistine garrison holds Bethlehem. David longs aloud: if only someone would give me water from the well by the gate of Bethlehem. Three of his mighty men break through the Philistine camp to get it. David does not go with them. (Scripture doesn’t name the three; the game sends Jashobeam, Eleazar and Shammah.)',
    outro: 'The three draw water from the well by the gate and carry it back through the Philistine lines to David.',
    enemies: [
      philistine(1, 'Philistine guard'),
      philistine(2, 'Second guard'),
      philistine(3, 'Third guard'),
      {
        id: 'philistine-archer',
        name: 'Philistine archer',
        art: 'archer',
        hp: 50,
        defense: 1,
        moves: [
          { name: 'Arrow', power: 18, target: 'hero' },
          { name: 'Volley', power: 24, target: 'hero' },
        ],
      },
    ],
  },
  {
    kind: 'scene',
    id: 'ch7-poured',
    title: 'Poured out',
    scripture: '2 Samuel 23:16–17; 1 Samuel 22:5',
    pages: [
      {
        art: 'david',
        scripture: '2 Samuel 23:16–17',
        text: 'David will not drink it. He pours it out to the LORD. Far be it from me, he says. Is this not the blood of the men who went at the risk of their lives?',
      },
      {
        art: 'david',
        scripture: '1 Samuel 22:5',
        text: 'The prophet Gad comes to David: do not stay in the stronghold. Go into the land of Judah. So David leaves, and goes into the forest of Hereth.',
      },
    ],
    outro: 'The water was never drunk. It was given to the LORD, and the men knew what they were worth to David.',
  },
]

/** Saul's men: David will not fight Israel's army any more than its king. */
const saulsMen = (n: number, name: string): EnemySpec => ({
  id: `sauls-men-${n}`,
  name,
  art: 'soldier',
  hp: 90,
  defense: 2,
  untouchable: true,
  moves: [
    { name: 'Close in', power: 16, target: 'hero' },
    { name: 'Close in', power: 22, target: 'hero' },
    { name: 'Surround them', power: 30, target: 'hero' },
    { name: 'Surround them', power: 30, target: 'hero' },
  ],
})

const CHAPTER_EIGHT: StoryStep[] = [
  {
    id: 'ch8-keilah',
    title: 'Keilah',
    scripture: '1 Samuel 23:1–5',
    goal: 'defeat',
    intro: 'The Philistines are fighting against Keilah and robbing the threshing floors. David inquires of the LORD: shall I go? Go, and save Keilah. His men are afraid, even here in Judah, so David asks again. Go down to Keilah, I will give the Philistines into your hand.',
    outro: 'David and his men strike the Philistines with a great blow, drive off their livestock, and save the people of Keilah.',
    enemies: [
      philistine(1, 'Philistine raider'),
      philistine(2, 'Second raider'),
      philistine(3, 'Third raider'),
      {
        id: 'philistine-archer',
        name: 'Philistine archer',
        art: 'archer',
        hp: 50,
        defense: 1,
        moves: [
          { name: 'Arrow', power: 18, target: 'hero' },
          { name: 'Volley', power: 24, target: 'hero' },
        ],
      },
    ],
  },
  {
    kind: 'scene',
    id: 'ch8-ephod',
    title: 'The ephod at Keilah',
    scripture: '1 Samuel 23:6–14',
    pages: [
      {
        art: 'saul',
        scripture: '1 Samuel 23:7–8',
        text: 'Saul hears that David is in Keilah. God has given him into my hand, he says: he has shut himself in a town with gates and bars. Saul calls out all the people to go down and besiege David and his men.',
      },
      {
        art: 'abiathar',
        scripture: '1 Samuel 23:9–12',
        text: 'David knows Saul is planning harm. Bring the ephod, he tells Abiathar, and he asks the LORD two questions.',
        revealed: 'Answered',
        reveal: [
          { label: 'Will Saul come down?', response: 'He will come down.' },
          { label: 'Will the men of Keilah hand me over?', response: 'They will hand you over.' },
        ],
      },
      {
        art: 'david',
        scripture: '1 Samuel 23:13–14',
        text: 'So David and his men, about six hundred now, leave Keilah and go wherever they can go. When Saul hears David has escaped, he gives up the march. David stays in the wilderness strongholds. Saul seeks him every day, but God does not give David into his hand.',
      },
    ],
    outro: 'The town David saved would have handed him over. He asked, he listened, and he left.',
  },
  {
    kind: 'scene',
    id: 'ch8-horesh',
    title: 'Horesh',
    scripture: '1 Samuel 23:15–18',
    pages: [
      {
        art: 'jonathan',
        scripture: '1 Samuel 23:15–16',
        text: 'David is in the wilderness of Ziph, at Horesh, afraid because Saul has come out to seek his life. Jonathan, Saul’s son, rises and goes to David at Horesh, and strengthens his hand in God.',
      },
      {
        art: 'jonathan',
        scripture: '1 Samuel 23:17–18',
        text: 'Do not be afraid, Jonathan says. My father will not find you. You will be king over Israel, and I will be next to you. Even my father knows it. The two of them make a covenant before the LORD. David stays at Horesh, and Jonathan goes home.',
      },
    ],
    outro: 'Jonathan came only to strengthen David’s hand in God. It is the last time Scripture shows the two of them together.',
  },
  {
    id: 'ch8-maon',
    title: 'Around the mountain',
    scripture: '1 Samuel 23:19–28',
    goal: 'escape',
    surviveRounds: 4,
    intro: 'The Ziphites tell Saul where David is hiding. In the wilderness of Maon, Saul goes along one side of the mountain, and David and his men along the other, hurrying to get away. Saul’s men are closing in around them. David will not fight Israel’s army or its king. Hold together until help comes.',
    outro: 'A messenger reaches Saul: hurry and come, the Philistines have raided the land. Saul turns back from chasing David. They call that place the Rock of Escape. David goes up to the strongholds of En Gedi.',
    enemies: [
      {
        id: 'saul',
        name: 'Saul',
        art: 'saul',
        hp: 100,
        defense: 0,
        untouchable: true,
        moves: [{ name: 'Presses the chase', power: 10, target: 'hero' }],
      },
      saulsMen(1, 'Saul’s men, one side'),
      saulsMen(2, 'Saul’s men, the other side'),
    ],
  },
  {
    kind: 'scene',
    id: 'ch8-engedi',
    title: 'En Gedi',
    scripture: '1 Samuel 24',
    pages: [
      {
        art: 'saul',
        scripture: '1 Samuel 24:1–3',
        text: 'Saul takes three thousand chosen men to the Rocks of the Wild Goats. By the road there are sheepfolds and a cave, and Saul goes in alone to relieve himself. David and his men are sitting far back in that same cave.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 24:4–7',
        text: 'This is the day, David’s men whisper. The LORD has given your enemy into your hand. Do what you like with him.',
        reveal: [
          { label: 'Strike him', response: 'The LORD forbid that I should lift my hand against the LORD’s anointed. David holds his men back.' },
          { label: 'Cut his robe', response: 'David creeps up and quietly cuts off a corner of Saul’s robe. Afterward his heart strikes him, even for that.' },
        ],
      },
      {
        art: 'david',
        scripture: '1 Samuel 24:8–15',
        text: 'Saul leaves the cave. David comes out behind him and calls: my lord the king! He bows with his face to the ground and holds up the corner of the robe. I could have killed you, and I did not. May the LORD judge between me and you.',
      },
      {
        art: 'saul',
        scripture: '1 Samuel 24:16–22',
        text: 'Saul weeps aloud. You are more righteous than I, he says. You repaid me good for evil. Now I know you will surely be king. Swear that you will not cut off my descendants. David swears it. Saul goes home, and David and his men go up to the stronghold.',
      },
    ],
    outro: 'David had the king in his hand and let him go. The LORD would judge between them.',
  },
  {
    kind: 'scene',
    id: 'ch8-abigail',
    title: 'Abigail',
    scripture: '1 Samuel 25',
    pages: [
      {
        art: 'samuel',
        scripture: '1 Samuel 25:1',
        text: 'Samuel dies. All Israel gathers to mourn him, and they bury him at his home in Ramah.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 25:2–13',
        text: 'Nabal of Maon is very rich, with three thousand sheep and a thousand goats, and harsh in all he does. At shearing time David sends ten young men to ask for whatever he can spare: David’s men guarded his shepherds. Who is David? Nabal answers. Shall I give my bread to men from who knows where? David says: every man strap on his sword. Four hundred go with him.',
      },
      {
        art: 'abigail',
        scripture: '1 Samuel 25:14–31',
        text: 'Abigail, Nabal’s wife, has good sense. A servant tells her: those men were a wall to us night and day. She loads donkeys with bread, wine, five sheep, grain, raisins and figs, and meets David on the mountain path. She bows to the ground. Let the blame be mine, she says. When the LORD makes you ruler, do not carry the grief of blood shed without cause.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 25:32–35',
        text: 'Blessed be the LORD who sent you to meet me today, David says. Blessed be your good sense, and blessed be you, who kept me from bloodguilt today. Go up in peace.',
      },
      {
        art: 'abigail',
        scripture: '1 Samuel 25:36–42',
        text: 'Nabal is feasting like a king. In the morning Abigail tells him everything, and his heart dies within him. About ten days later the LORD strikes Nabal, and he dies. David sends for Abigail, and she becomes his wife.',
      },
    ],
    outro: 'David drew his sword in anger. Abigail turned him back, and the LORD settled it.',
  },
  {
    kind: 'scene',
    id: 'ch8-spear',
    title: 'The spear and the jug',
    scripture: '1 Samuel 26',
    pages: [
      {
        art: 'saul',
        scripture: '1 Samuel 26:1–5',
        text: 'The Ziphites report David again, and Saul comes down with three thousand chosen men. David goes to see where Saul is camped. Saul lies asleep inside the ring of the camp, with Abner and the army around him.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 26:6–11',
        text: 'Who will go down with me into the camp? Abishai will. By night they stand over Saul, his spear stuck in the ground at his head. Let me pin him to the earth with one thrust, Abishai says. I won’t need a second.',
        reveal: [
          { label: 'Let Abishai strike', response: 'Do not destroy him. Who can lift his hand against the LORD’s anointed and be guiltless? The LORD will strike him, or his day will come.' },
          { label: 'Take the spear and the jug', response: 'David takes the spear and the water jug from beside Saul’s head. No one sees, no one wakes: a deep sleep from the LORD has fallen on them all.' },
        ],
      },
      {
        art: 'david',
        scripture: '1 Samuel 26:13–25',
        text: 'From a far hilltop David calls to Abner: why didn’t you guard your lord the king? Where are his spear and his jug? Saul knows his voice. I have sinned, Saul says. I have played the fool. Here is the king’s spear, David answers. Let one of the young men come over for it. Saul blesses him, and each goes his way.',
      },
    ],
    outro: 'Twice David spared the king. They never meet again.',
  },
]

const amalekite = (n: number, name: string): EnemySpec => ({
  id: `amalekite-${n}`,
  name,
  art: 'amalekite',
  hp: 75,
  defense: 3,
  moves: [
    { name: 'Curved blade', power: 20, target: 'hero' },
    { name: 'Drives off the captives', power: 14, target: 'ward' },
    { name: 'Curved blade', power: 22, target: 'hero' },
  ],
})

const CHAPTER_NINE: StoryStep[] = [
  {
    kind: 'scene',
    id: 'ch9-philistines',
    title: 'Among the Philistines',
    scripture: '1 Samuel 27; 28:1–2; 29',
    pages: [
      {
        art: 'david',
        scripture: '1 Samuel 27:1–4',
        text: 'David says in his heart: one of these days I will perish by Saul’s hand. Better to escape to the land of the Philistines. He crosses over to Achish, king of Gath, with his six hundred men and their households. When Saul hears it, he stops looking for him.',
      },
      {
        art: 'achish',
        scripture: '1 Samuel 27:5–7',
        text: 'Let me have a place in one of the country towns, David asks. Achish gives him Ziklag. David lives in Philistine country a year and four months.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 27:8–12',
        text: 'From Ziklag David raids the Geshurites, the Girzites and the Amalekites, and leaves no one alive to tell of it. Then he tells Achish he has raided the south of Judah. Achish believes him: he has made himself hated by his own people, Achish thinks. He will be my servant forever.',
      },
      {
        art: 'achish',
        scripture: '1 Samuel 28:1–2; 29',
        text: 'The Philistines gather to fight Israel, and Achish takes David with him. At Aphek the Philistine commanders object: isn’t this David, of the song? He could turn on us in the battle. Achish sends him back. David will not be at the battle against Saul.',
      },
    ],
    outro: 'Scripture tells the raids and the deceit without praise. The commanders’ refusal keeps David out of the war against Israel.',
  },
  {
    kind: 'scene',
    id: 'ch9-burned',
    title: 'Ziklag burned',
    scripture: '1 Samuel 30:1–8',
    pages: [
      {
        art: 'david',
        scripture: '1 Samuel 30:1–3',
        text: 'On the third day David and his men reach Ziklag. The Amalekites have raided it and burned it with fire. They have taken the women and everyone in it captive, killing no one, and gone on their way.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 30:4–6',
        text: 'David and his men weep aloud until they have no strength left to weep. David’s two wives, Ahinoam and Abigail, are among the captives. The men are bitter in soul over their sons and daughters, and they talk of stoning David. But David strengthens himself in the LORD his God.',
      },
      {
        art: 'abiathar',
        scripture: '1 Samuel 30:7–8',
        text: 'Bring me the ephod, David tells Abiathar. He inquires of the LORD.',
        revealed: 'Answered',
        reveal: [
          { label: 'Shall I pursue this band?', response: 'Pursue.' },
          { label: 'Will I overtake them?', response: 'You will surely overtake them, and you will surely rescue.' },
        ],
      },
    ],
    outro: 'Everything was gone, and the men had turned on him. David found his strength in the LORD before he found the enemy.',
  },
  {
    kind: 'scene',
    id: 'ch9-besor',
    title: 'The brook Besor',
    scripture: '1 Samuel 30:9–16',
    pages: [
      {
        art: 'david',
        scripture: '1 Samuel 30:9–10',
        text: 'David and the six hundred come to the brook Besor. Two hundred are too exhausted to cross, and they stay behind with the baggage. David goes on with four hundred.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 30:11–15',
        text: 'In the field they find an Egyptian, too weak to stand. He has had no food or water for three days and nights.',
        reveal: [
          { label: 'Give him bread and water', response: 'They give him bread and water, a piece of fig cake and two clusters of raisins, and his spirit revives.' },
          { label: 'Whose are you?', response: 'I am a servant of an Amalekite. My master left me behind when I fell sick, three days ago. Swear you won’t kill me or hand me over, and I will take you down to them.' },
        ],
      },
      {
        art: 'david',
        scripture: '1 Samuel 30:16',
        text: 'He leads them down. The Amalekites are spread out over the land, eating and drinking and dancing over the great spoil they took from Philistia and from Judah.',
      },
    ],
    outro: 'A sick slave left to die, fed by David’s men, leads them to the camp.',
  },
  {
    id: 'ch9-recover',
    title: 'Recover everything',
    scripture: '1 Samuel 30:17–20',
    goal: 'protect',
    intro: 'David strikes the Amalekite camp at twilight, and the fight runs on into the next evening. Keep the captives safe and bring every one of them home.',
    outro: 'Only four hundred young men escape, riding off on camels. David recovers everything the Amalekites took, and rescues his two wives. Nothing is missing, small or great.',
    ward: { name: 'Abigail and the captives', hp: 110, art: 'abigail' },
    enemies: [
      amalekite(1, 'Amalekite raider'),
      amalekite(2, 'Second raider'),
      amalekite(3, 'Third raider'),
      amalekite(4, 'Fourth raider'),
    ],
  },
  {
    kind: 'scene',
    id: 'ch9-share',
    title: 'Share alike',
    scripture: '1 Samuel 30:21–31',
    pages: [
      {
        art: 'david',
        scripture: '1 Samuel 30:21–22',
        text: 'They come back to the two hundred at the brook Besor. Some wicked and worthless men among those who went say: they didn’t go with us, so they get none of the spoil. Let each one take his wife and children and go.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 30:23–25',
        text: 'You shall not do so, my brothers, David says, with what the LORD has given us. He kept us and gave the raiders into our hand. The share of the one who stays by the baggage will be the same as the share of the one who goes down into battle. They shall share alike. From that day it becomes a rule in Israel.',
      },
      {
        art: 'david',
        scripture: '1 Samuel 30:26–31',
        text: 'David sends part of the spoil to the elders of Judah, his friends, town by town, as far as Hebron: here is a gift for you from the spoil of the enemies of the LORD.',
      },
    ],
    outro: 'Those who held the baggage shared with those who fought. The gifts went ahead of David to Hebron.',
  },
]

const STEPS: Record<number, StoryStep[]> = {
  1: CHAPTER_ONE,
  2: CHAPTER_TWO,
  3: CHAPTER_THREE,
  4: CHAPTER_FOUR,
  5: CHAPTER_FIVE,
  6: CHAPTER_SIX,
  7: CHAPTER_SEVEN,
  8: CHAPTER_EIGHT,
  9: CHAPTER_NINE,
}

const KEEPSAKES: Record<number, Keepsake> = {
  1: { id: 'sling-staff', name: 'The sling and the shepherd’s staff', scripture: '1 Samuel 17:40' },
  2: { id: 'anointing-horn', name: 'The horn of anointing oil', scripture: '1 Samuel 16:13' },
  3: { id: 'lyre', name: 'The lyre', scripture: '1 Samuel 16:23' },
  4: { id: 'goliath-armor', name: 'Goliath’s armor', scripture: '1 Samuel 17:54' },
  6: { id: 'goliath-sword', name: 'Goliath’s sword', scripture: '1 Samuel 21:9' },
  9: { id: 'spoil-gift', name: 'A gift from the spoil', scripture: '1 Samuel 30:26' },
  8: { id: 'robe-corner', name: 'The corner of Saul’s robe', scripture: '1 Samuel 24:4' },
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
