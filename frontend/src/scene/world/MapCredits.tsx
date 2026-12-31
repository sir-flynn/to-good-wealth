import { Dialog } from '../../ui/common/Dialog'
import text from '../../ui/common/text.module.css'
import { Credits } from '../../world/credits/Credits'
import { catalogue, type Catalogue } from '../../world/maps/catalogue'
import { HOMES_INVENTED, NONE_CONNECTED } from './words'
import styles from './WorldPanels.module.css'

/** Everybody whose maps are in this build, wherever they are seen. */
export function MapCredits({ onClose, from = catalogue }: { onClose(): void; from?: Catalogue }) {
  const extracts = [...new Set([...from.maps, ...from.sites].flatMap(({ extract }) => extract ?? []))]
  return (
    <Dialog title="Map credits" onClose={onClose}>
      <p className={text.body}>{NONE_CONNECTED} {HOMES_INVENTED}</p>
      <div className={styles.globe}><Credits credits={Object.values(from.credits)} extracts={extracts} /></div>
    </Dialog>
  )
}
