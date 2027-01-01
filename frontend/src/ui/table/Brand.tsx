import { Logo } from '../Logo'
import styles from './Corner.module.css'
import { usePlaces } from './usePlaces'

/** The mark of the game, at the left of the place cards where a window is wide enough for it. */
export const Brand = () => usePlaces().places.form === 'laptop' && <Logo variant="mark" className={styles.brand} />
