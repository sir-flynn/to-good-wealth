import { type KeyboardEvent, type ReactNode, useRef } from 'react'
import { audio } from '../../audio'
import { Icon } from '../common/Icon'
import type { IconName } from '../common/icons'
import styles from './Opened.module.css'

export interface SheetTab { name: string; /** Where that is not its name. */ label?: string; icon?: IconName; /** Under its name, where something in it is new: "2 unread". */ note?: string; /** The id of the page it opens, if not its own. */ opens?: string; content?: ReactNode }

/** The look of a tab, for what stands among them and is none. */
export const TAB = styles.tab

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/** Spaces are taken out, because a space in an id reads as two of them. */
export const tabIds = (group: string, name: string) => { const id = `${group}${name.replaceAll(' ', '-')}`; return { tab: `${id}-tab`, page: `${id}-page` } }

interface Props { label: string; list: SheetTab[]; chosen?: string; group: string; /** One under the other. */ upright: boolean; onChoose: (name: string) => void }

/** The tabs of an opened thing, which the arrow keys go through. */
export function SheetTabs({ label, list, chosen, group, upright, onChoose }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const choose = (name: string) => {
    audio.play('ui-click')
    onChoose(name)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const at = list.findIndex(({ name }) => name === chosen)
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? list.length - 1 : event.key in STEPS ? (at + STEPS[event.key] + list.length) % list.length : -1
    if (to < 0) return
    event.preventDefault()
    choose(list[to].name)
    ref.current?.querySelectorAll<HTMLElement>('[role=tab]')[to]?.focus()
  }
  return (
    <div ref={ref} role="tablist" aria-label={label} aria-orientation={upright ? 'vertical' : undefined} className={styles.list} onKeyDown={onKeyDown}>
      {list.map(({ name, label: words = name, icon, note, opens }) => (
        <button key={name} type="button" role="tab" id={tabIds(group, name).tab} aria-selected={name === chosen} aria-controls={opens ?? tabIds(group, name).page} tabIndex={name === chosen ? 0 : -1} className={styles.tab} onClick={() => choose(name)}>
          {note ? <span>{words}<span className={styles.fresh}><i aria-hidden="true" />{note}</span></span> : words}{icon && <Icon name={icon} size={22} weight={8} />}
        </button>
      ))}
    </div>
  )
}
