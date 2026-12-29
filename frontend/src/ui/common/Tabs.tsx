import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { audio } from '../../audio'
import styles from './Tabs.module.css'

export interface Tab { name: string; content: ReactNode }

const TabContext = createContext<(name: string) => void>(() => {})
/** For something in one part that leads to another. */
export const useOpenTab = () => useContext(TabContext)

/** Where a key takes somebody from one tab, or null if it is not a key for tabs. */
function moveTo(key: string, from: number, count: number): number | null {
  switch (key) {
    case 'ArrowRight': return (from + 1) % count
    case 'ArrowLeft': return (from - 1 + count) % count
    case 'Home': return 0
    case 'End': return count - 1
    default: return null
  }
}

/** Spaces are taken out, because a space in an id reads as two of them. */
const idsOf = (group: string, name: string) => {
  const part = `${group}-${name.replaceAll(' ', '-')}`
  return { tab: `${part}-tab`, panel: part }
}

/** One part at a time. The others stay in the page, so nothing typed in them is lost. With only one part, there are no tabs. It opens at the first, or at start. */
export function Tabs({ label, tabs, start = tabs[0].name }: { label: string; tabs: Tab[]; start?: string }) {
  const id = useId()
  const [wanted, setWanted] = useState(start)
  const chosen = Math.max(0, tabs.findIndex(({ name }) => name === wanted)) // a part may go while it is open
  const list = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const seen = useRef(wanted)

  // The tabs stay in view as the rest scrolls, and the part just opened starts from its beginning.
  useLayoutEffect(() => {
    if (seen.current === wanted) return
    seen.current = wanted
    if (top.current && list.current && top.current.getBoundingClientRect().top < list.current.getBoundingClientRect().top) top.current.scrollIntoView({ block: 'start' })
  }, [wanted])

  function choose(index: number) {
    audio.play('ui-click')
    setWanted(tabs[index].name)
  }

  function onKeyDown(event: KeyboardEvent) {
    const next = moveTo(event.key, chosen, tabs.length)
    if (next === null) return
    event.preventDefault()
    choose(next)
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus()
  }

  if (tabs.length === 1) return tabs[0].content
  return (
    <div>
      <div ref={top} />
      <div ref={list} role="tablist" aria-label={label} className={styles.tabs} onKeyDown={onKeyDown}>
        {tabs.map(({ name }, i) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={idsOf(id, name).tab}
            aria-selected={i === chosen}
            aria-controls={idsOf(id, name).panel}
            tabIndex={i === chosen ? 0 : -1}
            className={styles.tab}
            onClick={() => choose(i)}
          >
            {name}
          </button>
        ))}
      </div>
      {tabs.map(({ name, content }, i) => (
        <div key={name} role="tabpanel" id={idsOf(id, name).panel} aria-labelledby={idsOf(id, name).tab} hidden={i !== chosen} className={styles.panel}><TabContext value={setWanted}>{content}</TabContext></div>
      ))}
    </div>
  )
}
