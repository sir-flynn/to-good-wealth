import { BoxGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { painted } from '../painted'

const LENGTH = 0.86
const TRAY = '#2a1a38'
const WHITE = '#ffffff'

/** A raised bar in a dark tray, along z. White takes the owner's colour; the tray stays dark whatever the colour is. */
export function buildOwnerMark(): BufferGeometry {
  const tray = painted(new BoxGeometry(0.072, 0.016, LENGTH + 0.024).toNonIndexed().translate(0, 0.008, 0), TRAY)
  const bar = painted(new RoundedBoxGeometry(0.048, 0.044, LENGTH, 1, 0.012).translate(0, 0.022, 0), WHITE)
  const mark = mergeGeometries([tray, bar])
  tray.dispose()
  bar.dispose()
  return mark
}
