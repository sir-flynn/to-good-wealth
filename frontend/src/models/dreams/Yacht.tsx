import { Matrix4 } from 'three'
import { useQuality } from '../../settings/quality'
import type { ModelBuilder } from '../sculpt/model'
import { Sculptor } from '../sculpt/Sculptor'
import { Sculpture } from '../Sculpture'
import { sculptYacht } from './yachtSculpture'
import { LENGTH } from './yachtHull'

const HULL = 11.6

const buildYacht: ModelBuilder = (solid, _glass, detail) => {
  const yacht = new Sculptor()
  sculptYacht(yacht, detail)
  const k = HULL / LENGTH
  solid.append(yacht, new Matrix4().makeScale(k, k, k).setPosition(-HULL / 2, 0, 0))
}

/** The yacht at the size of the main house, for mooring on open water: 11.6 long, centred, bow towards +x, waterline at y = 0. */
export function Yacht({ lamps }: { lamps: number }) {
  const { detail } = useQuality()
  return <Sculpture name="yacht" builder={buildYacht} detail={detail} lamps={lamps} grain={1} />
}
