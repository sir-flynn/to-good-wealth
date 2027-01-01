import type { ReactNode } from 'react'
import { audio } from '../../audio'
import { money } from '../../net/money'
import { TAB } from '../table/SheetTabs'
import styles from './Folder.module.css'

interface Props { name: string; chosen: boolean; onChoose: () => void; icon?: ReactNode; price?: number; /** Under the name. */ words?: string; children?: ReactNode; label?: string; /** It stands on the cover. */ tab?: boolean }

const LONG = 21 // letters, past which a name does not fit on a tab in two lines

/** One thing in the folder: a row of the page at the left, or a tab where there is only one page. */
export const Choice = ({ name, chosen, onChoose, icon, price, words, children, label, tab }: Props) => (
  <li>
    <button
      type="button"
      className={tab ? TAB : styles.choice}
      data-choice
      aria-current={chosen ? 'page' : undefined}
      aria-label={[name, price !== undefined && `${money(price)} a share`, words, label].filter(Boolean).join(', ')}
      onClick={() => {
        audio.play('ui-click')
        onChoose()
      }}
    >
      {icon}
      <span className={styles.named}><span className={`${styles.name} ${name.length > LONG ? styles.long : ''}`}>{name}</span>{words && <span className={styles.words}>{words}{children}</span>}</span>
      {tab && children}
      {price !== undefined && <span className={styles.sum}>{money(price)}</span>}
    </button>
  </li>
)
