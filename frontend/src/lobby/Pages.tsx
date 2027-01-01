import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef } from 'react'
import { audio } from '../audio'
import { useMoreBelow } from '../ui/common/useMoreBelow'
import styles from './Pages.module.css'

export type Page = 'table' | 'choices'

const PAGES: { page: Page; title: string; says?: string }[] = [
  { page: 'table', title: 'The table' },
  { page: 'choices', title: 'Your choices', says: 'Your choices: your dream and your piece' },
]

interface Props { page: Page; onPage: (page: Page) => void; children: ReactNode }

/** The two pages of a phone, one at a time. The tabs stay while a page scrolls under them, and each page opens at its beginning. */
export function Pages({ page, onPage, children }: Props) {
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const more = useMoreBelow(content)
  useEffect(() => { content.current?.scrollTo(0, 0) }, [page])

  function onKeyDown(event: KeyboardEvent) {
    if (!/^Arrow(Right|Left|Up|Down)$/.test(event.key)) return
    event.preventDefault()
    const other = PAGES.find((one) => one.page !== page)!
    audio.play('ui-click')
    onPage(other.page)
    list.current?.querySelector<HTMLElement>(`[data-page=${other.page}]`)?.focus()
  }

  return (
    <div className={styles.pages}>
      <div ref={list} role="tablist" aria-label="Before the game" className={styles.tabs} onKeyDown={onKeyDown}>
        {PAGES.map((one) => (
          <button
            key={one.page}
            type="button"
            role="tab"
            data-page={one.page}
            id={`${id}-${one.page}`}
            aria-label={one.says}
            aria-selected={one.page === page}
            aria-controls={`${id}-page`}
            tabIndex={one.page === page ? 0 : -1}
            className={styles.tab}
            onClick={() => {
              audio.play('ui-click')
              onPage(one.page)
            }}
          >
            {one.title}
          </button>
        ))}
      </div>
      <div ref={content} role="tabpanel" id={`${id}-page`} aria-labelledby={`${id}-${page}`} className={styles.content} data-more={more || undefined}>{children}</div>
    </div>
  )
}
