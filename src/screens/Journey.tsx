import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeftRight, Check, ChevronLeft, Lock, Shield, Sparkles, Sword, Users } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { getGame, recordVictory, type GameState } from '../db'
import { Figure } from '../game/Art'
import { campBonus, computeCamp, type CampBonus } from '../game/camp'
import {
  ABILITIES,
  actionProblem,
  STRIKES,
  enemies,
  enemyPhase,
  heroAct,
  heroes,
  heroesDone,
  intentOf,
  makeEnemy,
  makeHero,
  onField,
  reserves,
  makeWard,
  startBattle,
  ward,
  type AbilityId,
  type BattleState,
  type Fighter,
  type HeroAction,
} from '../game/battle'
import { COMPANIONS, filledFor, MAX_ON_FIELD, nameOf, party } from '../game/party'
import { CHAPTERS, skirmishFor, type Chapter, type StoryBattle, type StoryScene } from '../game/story'
import type { CaveState } from '../useCave'
import { Brook } from './Brook'
import { Camp } from './Camp'

const ENEMY_DELAY_MS = 750
/** From this much Wisdom, David reads how hard the enemy's next blow will land. */
const WISDOM_TO_READ_DAMAGE = 12

export function Journey({ cave, today }: { cave: CaveState; today: string }) {
  const [view, setView] = useState<'story' | 'brook' | 'camp'>('story')
  const [battle, setBattle] = useState<{ def: StoryBattle; chapter?: Chapter } | null>(null)
  const [scene, setScene] = useState<{ def: StoryScene; chapter: Chapter } | null>(null)
  const game = useLiveQuery(getGame, [])
  const camp = useMemo(
    () =>
      game &&
      computeCamp({
        entries: cave.entries,
        habits: cave.allHabits,
        doneById: cave.doneByHabit,
        paused: cave.paused,
        today,
        buildings: game.buildings,
      }),
    [cave, today, game],
  )
  if (!game || !camp) return null

  if (scene) {
    return <SceneView {...scene} today={today} onExit={() => setScene(null)} />
  }

  if (battle) {
    return (
      <BattleView
        {...battle}
        game={game}
        bonus={campBonus(game.buildings, camp.fire)}
        level={cave.level.level}
        today={today}
        onExit={() => setBattle(null)}
      />
    )
  }

  return (
    <>
      <div className="segmented" role="tablist" aria-label="Journey views">
        <button role="tab" aria-selected={view === 'story'} onClick={() => setView('story')}>
          Story
        </button>
        <button role="tab" aria-selected={view === 'brook'} onClick={() => setView('brook')}>
          The Brook
        </button>
        <button role="tab" aria-selected={view === 'camp'} onClick={() => setView('camp')}>
          Camp
        </button>
      </div>
      {view === 'brook' ? (
        <Brook cave={cave} />
      ) : view === 'camp' ? (
        <Camp cave={cave} game={game} camp={camp} />
      ) : (
        <Story
          cave={cave}
          game={game}
          today={today}
          onFight={(def, chapter) => setBattle({ def, chapter })}
          onRead={(def, chapter) => setScene({ def, chapter })}
        />
      )}
    </>
  )
}

interface StoryProps {
  cave: CaveState
  game: GameState
  today: string
  onFight: (def: StoryBattle, chapter?: Chapter) => void
  onRead: (def: StoryScene, chapter: Chapter) => void
}

function Story({ cave, game, today, onFight, onRead }: StoryProps) {
  const level = cave.level.level
  const opened = CHAPTERS.filter((c) => level >= c.level)
  const skirmish = skirmishFor(opened.length)
  const skirmishDone = game.memorials.some((m) => m.date === today)
  const keepsakes = CHAPTERS.flatMap((c) => (c.keepsake && game.keepsakes.includes(c.keepsake.id) ? [c.keepsake] : []))

  return (
    <>
      <header className="page-head">
        <h1>Journey</h1>
        <span className="brook-who">{cave.level.rank}</span>
      </header>

      <section className="card skirmish">
        <div className="skirmish-top">
          <div>
            <p className="eyebrow">Daily skirmish</p>
            <h2 className="chapter-title">{skirmish.title}</h2>
          </div>
          <Figure art={skirmish.enemies[0].art} size={64} />
        </div>
        <p>{skirmish.intro}</p>
        {skirmishDone ? (
          <p className="form-ok">
            <Check size={16} aria-hidden /> Won today. A memorial stone stands for it.
          </p>
        ) : (
          <button className="btn btn-primary btn-block" onClick={() => onFight(skirmish)}>
            <Sword size={18} aria-hidden /> Fight
          </button>
        )}
      </section>

      <section className="card remembrance">
        <p>
          <strong>Ebenezer:</strong> {game.memorials.length} memorial {game.memorials.length === 1 ? 'stone' : 'stones'}
        </p>
        {keepsakes.length > 0 && (
          <p>
            <strong>Keepsakes:</strong> {keepsakes.map((k) => k.name).join(', ')}
          </p>
        )}
        <p className="hint">They stand in the camp.</p>
      </section>

      <section className="card">
        <p className="camp-label">
          <Users size={16} aria-hidden /> With David: {party(level).map(nameOf).join(', ')}
        </p>
        {COMPANIONS.filter((c) => level < c.joinLevel).length > 0 && (
          <p className="hint">
            Still to come:{' '}
            {COMPANIONS.filter((c) => level < c.joinLevel)
              .map((c) => `${c.name} (level ${c.joinLevel})`)
              .join(', ')}
            .
          </p>
        )}
      </section>

      {CHAPTERS.map((chapter) => {
        const open = level >= chapter.level
        return (
          <section key={chapter.number} className={`card chapter${open ? '' : ' is-locked'}`}>
            <p className="eyebrow">
              Chapter {chapter.number} · {chapter.rank}
            </p>
            <h2 className="chapter-title">{chapter.title}</h2>
            {!open ? (
              <p className="hint">
                <Lock size={14} aria-hidden /> Opens at {chapter.rank}, level {chapter.level}.
              </p>
            ) : (
              <>
                <p>{chapter.intro}</p>
                <p className="hint">{chapter.scripture}</p>
                {chapter.steps.length === 0 ? (
                  <p className="hint">This chapter is written in a later stage.</p>
                ) : (
                  <ul className="battle-list">
                    {chapter.steps.map((b, i) => {
                      const won = game.won.includes(b.id)
                      const placed = (game.filled.david?.length ?? 1) - 1 // the starting stone is free
                      const afterLast = i === 0 || game.won.includes(chapter.steps[i - 1].id)
                      const needsStones = b.kind !== 'scene' && placed < (b.minStones ?? 0)
                      const ready = afterLast && !needsStones
                      return (
                        <li key={b.id}>
                          <button
                            className="battle-row"
                            disabled={!ready}
                            onClick={() => (b.kind === 'scene' ? onRead(b, chapter) : onFight(b, chapter))}
                          >
                            <span className="battle-row-name">{b.title}</span>
                            <span className="battle-row-state">
                              {won
                                ? b.kind === 'scene'
                                  ? 'Read again'
                                  : 'Won · fight again'
                                : ready
                                  ? b.kind === 'scene'
                                    ? 'Read'
                                    : 'Fight'
                                  : !afterLast
                                    ? 'After the step before'
                                    : 'Place a stone on the Brook first'}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </>
            )}
          </section>
        )
      })}
    </>
  )
}

interface BattleProps {
  def: StoryBattle
  chapter?: Chapter
  game: GameState
  bonus: CampBonus
  level: number
  today: string
  onExit: () => void
}

function BattleView({ def, chapter, game, bonus, level, today, onExit }: BattleProps) {
  const begin = () =>
    startBattle(
      [
        // A chapter's battles use who was with David at that point in the story; skirmishes use today's party.
        ...(def.cast ?? (def.solo ? ['david' as const] : party(chapter ? chapter.level : level))).map((c, i) => {
          const made = makeHero(c, nameOf(c), filledFor(game.filled, c), bonus)
          const hero = {
            ...made,
            calm: def.mode === 'calm',
            abilities: c === 'david' && def.grant ? [...new Set([...made.abilities, ...def.grant])] : made.abilities,
            cooldowns: def.slingReadyIn ? { ...made.cooldowns, sling: def.slingReadyIn } : made.cooldowns,
          }
          return i >= MAX_ON_FIELD ? { ...hero, reserve: true } : hero
        }),
        ...def.enemies.map(makeEnemy),
        ...(def.ward ? [makeWard(def.ward.name, def.ward.hp, def.ward.art)] : []),
      ],
      def.intro,
      def.surviveRounds,
    )
  const [state, setState] = useState<BattleState>(begin)
  const [busy, setBusy] = useState(false)
  const [target, setTarget] = useState<string>()
  const [ally, setAlly] = useState<string>()
  const [picking, setPicking] = useState<'ability' | 'swap' | null>(null)
  const [reward, setReward] = useState<{ memorial: boolean; keepsake: boolean } | null>(null)
  const recorded = useRef(false)

  // Whoever on the field hasn't acted yet this round takes the next action.
  const actor =
    onField(state).find((h) => h.hp > 0 && !h.acted) ?? onField(state).find((h) => h.hp > 0) ?? heroes(state)[0]
  const waiting = reserves(state).filter((h) => h.hp > 0)
  const readDamage = bonus.readDamage || onField(state).some((h) => h.wisdom >= WISDOM_TO_READ_DAMAGE)
  const living = enemies(state).filter((e) => e.hp > 0)
  // In a calming encounter only Faith helps; against Saul, nothing that strikes.
  const usable = (id: AbilityId) =>
    (!actor.calm || ABILITIES[id].stat === 'faith') && !(living.some((e) => e.untouchable) && STRIKES.has(id))
  const chosen = living.find((e) => e.id === target) ?? living[0]

  useEffect(() => {
    if (state.result !== 'won' || recorded.current) return
    recorded.current = true
    void recordVictory(def.id, today, chapter).then(setReward)
  }, [state.result, def.id, today, chapter])

  const act = (action: HeroAction) => {
    if (busy || actionProblem(state, actor.id, action)) return
    const next = heroAct(state, actor.id, action)
    setState(next)
    setPicking(null)
    if (heroesDone(next)) {
      setBusy(true)
      setTimeout(() => {
        setState((s) => enemyPhase(s))
        setBusy(false)
      }, ENEMY_DELAY_MS)
    }
  }

  const restart = () => {
    recorded.current = false
    setReward(null)
    setState(begin())
  }

  return (
    <div className="battle">
      <button className="link back" onClick={onExit}>
        <ChevronLeft size={18} aria-hidden /> Leave battle
      </button>
      <header className="page-head">
        <h1>{def.title}</h1>
        <span className="brook-who">Round {state.round}</span>
      </header>
      {heroes(state).length > 1 && state.result === 'ongoing' && <p className="hint">{actor.name}’s turn.</p>}
      {def.goal === 'protect' && def.ward && (
        <p className="hint">
          {def.ward.art && def.ward.art !== 'lamb'
            ? `Protect ${def.ward.name}. If they fall, the battle is lost.`
            : 'Protect the lamb. If it falls, the battle is lost.'}
        </p>
      )}
      {def.goal === 'escape' && state.result === 'ongoing' && (
        <p className="hint">
          Hold out {Math.max(0, (def.surviveRounds ?? 0) - state.round + 1)} more{' '}
          {(def.surviveRounds ?? 0) - state.round + 1 === 1 ? 'round' : 'rounds'} to get away.
          {living.some((e) => e.untouchable) &&
            (living.filter((e) => e.untouchable).length > 1 ? ' David will not strike the king or his men.' : ' David will not strike the king.')}
        </p>
      )}

      <section className="foes">
        {enemies(state).map((e) => {
          const intent = intentOf(state, e)
          return (
            <button
              key={e.id}
              className={`fighter foe${e.id === chosen?.id ? ' is-target' : ''}${e.hp === 0 ? ' is-down' : ''}`}
              onClick={() => setTarget(e.id)}
              aria-label={`${e.name}, ${e.hp} of ${e.maxHp} health${e.id === chosen?.id ? ', targeted' : ''}`}
            >
              {intent && (
                <span className="intent">
                  Next: {intent.move.name} → {intent.target.name}
                  {(readDamage || e.effects.revealed) && ` (${intent.damage})`}
                </span>
              )}
              <Hit fighter={e} state={state}>
                <Figure art={e.art} size={e.champion ? 132 : 96} />
              </Hit>
              <span className="fighter-name">{e.name}</span>
              <Bar f={e} />
            </button>
          )
        })}
      </section>

      <section className="allies">
        {[...onField(state), ...(ward(state) ? [ward(state)!] : [])].map((f) => (
          <button
            key={f.id}
            className={`fighter ally${f.id === actor.id ? ' is-actor' : ''}${f.id === ally ? ' is-ally' : ''}${f.hp === 0 ? ' is-down' : ''}`}
            onClick={() => setAlly(f.id)}
            aria-label={`${f.name}, ${f.hp} of ${f.maxHp} health`}
          >
            <Hit fighter={f} state={state}>
              <Figure art={f.art} size={64} />
            </Hit>
            <span className="fighter-name">
              {f.name}
              {f.guarding && ' · guarding'}
              {f.effects.refuge && ' · refuge'}
            </span>
            <Bar f={f} />
          </button>
        ))}
      </section>

      {waiting.length > 0 && <p className="hint">In reserve: {waiting.map((h) => h.name).join(', ')}</p>}

      <ol className="battle-log" aria-live="polite">
        {state.log.slice(-3).map((line, i) => (
          <li key={state.log.length - 3 + i}>{line}</li>
        ))}
      </ol>

      {state.result === 'ongoing' ? (
        picking === 'swap' ? (
          <div className="ability-list">
            {waiting.map((h) => (
              <button key={h.id} className="ability" disabled={busy} onClick={() => act({ kind: 'swap', with: h.id })}>
                <span className="ability-name">
                  Bring in {h.name}
                </span>
                <span className="ability-desc">
                  {actor.name} steps back. {h.hp}/{h.maxHp} health.
                </span>
              </button>
            ))}
            <button className="btn btn-quiet btn-block" onClick={() => setPicking(null)}>
              Back
            </button>
          </div>
        ) : picking === 'ability' ? (
          <div className="ability-list">
            {actor.abilities
              .filter(usable)
              .map((id) => {
              const a = ABILITIES[id]
              const wait = actor.cooldowns[id]
              return (
                <button
                  key={id}
                  className="ability"
                  disabled={!!wait || busy}
                  onClick={() => act({ kind: 'ability', id, target: a.target === 'ally' ? ally : chosen?.id })}
                >
                  <span className="ability-name">{a.name}</span>
                  <span className="ability-desc">{wait ? `Ready in ${wait}` : a.description}</span>
                </button>
              )
            })}
            <button className="btn btn-quiet btn-block" onClick={() => setPicking(null)}>
              Back
            </button>
          </div>
        ) : (
          <div className={`actions${waiting.length ? ' has-swap' : ''}`}>
            {!living.some((e) => e.untouchable) && (
              <button className="btn" disabled={busy} onClick={() => chosen && act({ kind: 'attack', target: chosen.id })}>
                <Sword size={18} aria-hidden /> {actor.calm ? 'Play' : 'Attack'}
              </button>
            )}
            {actor.abilities.some(usable) && (
              <button className="btn" disabled={busy} onClick={() => setPicking('ability')}>
                <Sparkles size={18} aria-hidden /> Ability
              </button>
            )}
            <button className="btn" disabled={busy} onClick={() => act({ kind: 'guard' })}>
              <Shield size={18} aria-hidden /> {actor.calm ? 'Be still' : def.goal === 'escape' ? 'Dodge' : 'Guard'}
            </button>
            {waiting.length > 0 && (
              <button className="btn" disabled={busy} onClick={() => setPicking('swap')}>
                <ArrowLeftRight size={18} aria-hidden /> Swap
              </button>
            )}
          </div>
        )
      ) : (
        <div className="card result">
          {state.result === 'won' ? (
            <>
              <h2 className="chapter-title">{def.mode === 'calm' ? 'Peace' : def.goal === 'escape' ? 'Escaped' : 'Victory'}</h2>
              <p>{def.outro}</p>
              {reward?.keepsake && chapter?.keepsake && (
                <p className="form-ok">Keepsake earned: {chapter.keepsake.name} ({chapter.keepsake.scripture}).</p>
              )}
              {reward && !chapter && (
                <p className={reward.memorial ? 'form-ok' : 'hint'}>
                  {reward.memorial ? 'A memorial stone is set in the Ebenezer.' : 'Today’s memorial stone is already set.'}
                </p>
              )}
              <button className="btn btn-primary btn-block" onClick={onExit}>
                Continue
              </button>
            </>
          ) : (
            <>
              <h2 className="chapter-title">Not this time</h2>
              <p>Losing costs nothing. Try again, or grow stronger on the Brook first.</p>
              <div className="confirm-actions">
                <button className="btn" onClick={onExit}>
                  Leave
                </button>
                <button className="btn btn-primary" onClick={restart}>
                  Try again
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

/** Shakes a figure each time it's struck. */
function Hit({ fighter, state, children }: { fighter: Fighter; state: BattleState; children: React.ReactNode }) {
  const hit = state.lastHits.includes(fighter.id)
  return (
    <span key={hit ? state.log.length : 'still'} className={hit ? 'shake' : undefined}>
      {children}
    </span>
  )
}

function Bar({ f }: { f: Fighter }) {
  const share = f.hp / f.maxHp
  return (
    <span className="hp">
      <span className="hp-bar">
        <span
          className="hp-fill"
          style={{ width: `${share * 100}%`, background: share > 0.5 ? '#3f9e7a' : share > 0.25 ? '#c8842a' : '#d4574a' }}
        />
      </span>
      <span className="hp-num">
        {f.hp}/{f.maxHp}
      </span>
    </span>
  )
}

/** A story step told in pages, for moments where Scripture gives no battle. */
function SceneView({ def, chapter, today, onExit }: { def: StoryScene; chapter: Chapter; today: string; onExit: () => void }) {
  const [index, setIndex] = useState(0)
  const [seen, setSeen] = useState<Set<number>>(new Set())
  const [open, setOpen] = useState<number | null>(null)
  const [reward, setReward] = useState<{ keepsake: boolean } | null>(null)
  const page = def.pages[index]
  const done = index >= def.pages.length
  const allSeen = !page?.reveal || seen.size === page.reveal.length

  const next = async () => {
    if (index === def.pages.length - 1) setReward(await recordVictory(def.id, today, chapter))
    setIndex(index + 1)
    setSeen(new Set())
    setOpen(null)
  }

  return (
    <div className="battle scene">
      <button className="link back" onClick={onExit}>
        <ChevronLeft size={18} aria-hidden /> Back to the story
      </button>
      <header className="page-head">
        <h1>{def.title}</h1>
      </header>
      {!done ? (
        <section className="card scene-page" key={index}>
          {page.art && (
            <div className="scene-art">
              <Figure art={page.art} size={120} />
            </div>
          )}
          <p className="scene-text">{page.text}</p>
          {page.reveal && (
            <ul className="battle-list">
              {page.reveal.map((r, i) => (
                <li key={r.label}>
                  <button
                    className="battle-row"
                    aria-expanded={open === i}
                    onClick={() => {
                      setOpen(i)
                      setSeen(new Set([...seen, i]))
                    }}
                  >
                    <span className="battle-row-name">{r.label}</span>
                    <span className="battle-row-state">{seen.has(i) ? (page.revealed ?? 'Seen') : 'Look'}</span>
                  </button>
                  {open === i && <p className="scene-response">{r.response}</p>}
                </li>
              ))}
            </ul>
          )}
          <p className="hint">{page.scripture}</p>
          <div className="scene-nav">
            <span className="hint">
              {index + 1} of {def.pages.length}
            </span>
            <button className="btn btn-primary" disabled={!allSeen} onClick={next}>
              {allSeen ? 'Continue' : 'Tap each one first'}
            </button>
          </div>
        </section>
      ) : (
        <section className="card result">
          <h2 className="chapter-title">{chapter.title}</h2>
          <p>{def.outro}</p>
          {reward?.keepsake && chapter.keepsake && (
            <p className="form-ok">
              Keepsake earned: {chapter.keepsake.name} ({chapter.keepsake.scripture}).
            </p>
          )}
          <button className="btn btn-primary btn-block" onClick={onExit}>
            Continue
          </button>
        </section>
      )}
    </div>
  )
}
