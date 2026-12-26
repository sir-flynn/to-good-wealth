import { audio } from '../audio'
import { useNowPlaying } from '../audio/nowPlaying'
import { useSettings } from './store'
import styles from './NowPlaying.module.css'

/** The name of the music being heard, with music on or off and the next track. Absent when there is no music to control. */
export function NowPlaying() {
  const { title, hasNext } = useNowPlaying()
  const { musicOn, muted, set } = useSettings()
  if (!title && musicOn && !muted) return null
  const status = muted ? 'Sound is muted' : musicOn ? title : 'Music is off'
  const toggle = musicOn ? 'Turn music off' : 'Turn music on'

  return (
    <div className={styles.strip} role="group" aria-label="Music">
      <button
        type="button"
        className={styles.button}
        aria-label={toggle}
        title={toggle}
        disabled={muted}
        onClick={() => {
          audio.play(musicOn ? 'ui-toggle-off' : 'ui-toggle-on')
          set({ musicOn: !musicOn })
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 18V5L19 3V16" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="16.5" cy="16" r="2.5" />
          {!musicOn && <path d="M2 2L22 22" />}
        </svg>
      </button>
      <span className={styles.title} title={title ?? undefined}>{status}</span>
      {title && hasNext && (
        <button
          type="button"
          className={styles.button}
          aria-label="Next track"
          title="Next track"
          onClick={() => {
            audio.play('ui-click')
            audio.nextTrack()
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M5 5L15 12L5 19ZM17 5H19V19H17Z" />
          </svg>
        </button>
      )}
    </div>
  )
}
