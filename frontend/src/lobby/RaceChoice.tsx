import type { GameState, RaceLength } from '../net/protocol'
import { useGame } from '../net/store'
import { audio } from '../audio'
import { Switch } from '../settings/Switch'
import { hoursOf } from './hours'
import styles from './RaceChoice.module.css'

const A_LONG_SITTING = 180 // minutes. A game has six hours left once a new version of the server is out, so long ones are told

const NAMES: Record<RaceLength, string> = { short: 'Short', normal: 'Normal', long: 'Long' }

/** How long the race is, and whether everybody begins with something. The host chooses, and everybody else can see what it will be. */
export function RaceChoice({ state, hosting }: { state: GameState; hosting: boolean }) {
  const send = useGame((game) => game.send)
  const { race } = state
  const chosen = race?.choices?.find(({ length }) => length === race.length)
  if (!race?.choices || !chosen) return null
  const headStart = Boolean(race.headStart)
  return (
    <section className={styles.race} aria-labelledby="race-title">
      <div className={styles.heading}><h2 id="race-title" className={styles.title}>The race</h2>{hosting && <span className={styles.guess}>times are a guess</span>}</div>
      {hosting ? (
        <div role="radiogroup" aria-labelledby="race-title" className={styles.lengths}>
          {race.choices.map(({ length, flag, minutes }) => (
            <label key={length} className={styles.length}>
              <input
                type="radio"
                name="race-length"
                checked={length === race.length}
                onChange={() => {
                  audio.play('ui-click')
                  send({ type: 'setLength', length })
                }}
              />
              <span className={styles.name}>{NAMES[length]}</span>
              <span>{flag} points</span>
              <span className={styles.time}>{hoursOf(minutes)}</span>
            </label>
          ))}
        </div>
      ) : <p className={styles.chosen}>A {NAMES[race.length].toLowerCase()} game, about {hoursOf(chosen.minutes)}.</p>}
      <p className={styles.note}>First to {chosen.flag} points calls the last lap, after about {chosen.rounds} rounds. From round {chosen.walks} the flag comes closer by itself.</p>
      {chosen.minutes >= A_LONG_SITTING && <p className={styles.note}>That is a long sitting. If a new version of the game comes out while you play, this one has to end within six hours.</p>}
      {hosting ? (
        <Switch
          label="A running start"
          note="Two things that pay already."
          checked={headStart}
          onChange={(on) => send({ type: 'setHeadStart', on })}
        />
      ) : <p className={styles.note}>{headStart ? 'Everybody begins with two small things that already pay.' : 'Everybody begins with a job and nothing else.'}</p>}
    </section>
  )
}
