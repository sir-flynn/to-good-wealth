import { MapCreditsButton } from '../scene/world/MapCreditsButton'
import { CornerTools } from '../settings/CornerTools'
import { FirstPage } from './FirstPage'
import styles from './Welcome.module.css'

export const Welcome = () => <FirstPage corner={<CornerTools />} credits={<MapCreditsButton className={styles.link} />} />
