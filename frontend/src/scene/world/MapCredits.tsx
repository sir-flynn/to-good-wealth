import { Dialog } from '../../ui/common/Dialog'
import { Credits } from '../../world/credits/Credits'
import { catalogue, type Catalogue } from '../../world/maps/catalogue'

/** Everybody whose maps are in this build, wherever they are seen. */
export function MapCredits({ onClose, from = catalogue }: { onClose(): void; from?: Catalogue }) {
  const extracts = [...new Set([...from.maps, ...from.sites].flatMap(({ extract }) => extract ?? []))]
  return <Dialog title="Who made the maps" onClose={onClose}><Credits credits={Object.values(from.credits)} extracts={extracts} /></Dialog>
}
