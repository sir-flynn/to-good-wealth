import { audio } from '../../audio'
import { Icon } from '../common/Icon'
import { type PageName, PICTURES, useGoToPage } from './pages'
import styles from './WayOn.module.css'

/** The look of a line that leads somewhere, for one that is not to a page. */
export const WAY = styles.way

/** A picture of where it leads, before the name, and an arrow after it. */
export const WayIcons = ({ name }: { name: keyof typeof PICTURES }) => <><Icon name={PICTURES[name]} size={24} weight={8} /><Icon name="down" size={18} weight={10} /></>

/** A line that turns to another page of the book. */
export function WayOn({ to, children = to }: { to: PageName; children?: string }) {
  const go = useGoToPage()
  return <button type="button" className={styles.way} onClick={() => { audio.play('ui-click'); go(to) }}>{children}<WayIcons name={to} /></button>
}
