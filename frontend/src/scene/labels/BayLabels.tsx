import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Vector3 } from 'three'
import { useGame } from '../../net/store'
import { useLayout } from '../../ui/useLayout'
import { NO_INSETS } from '../camera/framing'
import { AQUALOT, DREAM_PLOTS, PLOT_SCALE, TOWN_REACH, type Vec3 } from '../layout'
import { AT_SEA, seatsIn } from '../seats'
import { lookAt, useBoard } from '../store'
import { useGuide, visitTown } from '../town/guide'
import { boardTowns } from '../town/handle'
import { dropLabel, labelElements, useLabels } from './anchors'
import { placeNames } from './bayNames'

const AFTER_CAMERA = -0.5
/** What else lies over the bay: news that sticks out above the things of an upright phone, and the strip under the place cards of one on its side. */
const SLIP = 32
const STRIP = 116
const point = new Vector3()

interface Named { id: string; /** The foot of what it names, on the side nearest to the player. */ at: Vec3; title: string; more: string | null; press: () => void }

/** While the whole bay is in view: what each dream is called and whose it is, and whose town is where. A press goes there, which a keyboard can do nowhere else. */
export function BayLabels() {
  const wide = useBoard(({ wide }) => wide)
  return wide && <Names />
}

function Names() {
  const state = useGame((s) => s.state)
  const myId = useGame((s) => s.myId)
  const towns = useGuide(({ open }) => open)
  const layout = useLayout()
  const { width, height } = useThree((s) => s.size)
  const names = useMemo((): Named[] => {
    if (!state) return []
    const { players, dreams } = state
    const seated = seatsIn(state).flatMap((id, plot): Named[] => {
      const dream = dreams.find((each) => each.id === id)
      if (!dream) return []
      const [x, , z] = dream.id === AT_SEA ? AQUALOT.position : DREAM_PLOTS[plot].position
      const whose = players.filter(({ dreamId }) => dreamId === dream.id)
      return [{ id: `dream ${dream.id}`, at: [x, 0, z + 1.6 * PLOT_SCALE], title: dream.name, more: whose.map(({ id, name }) => (id === myId ? 'Yours' : name)).join(', ') || null, press: () => lookAt(dream.id) }]
    })
    const standing = towns ? players.flatMap(({ id, name }): Named[] => {
      const place = boardTowns.whereIs(id)
      return place ? [{ id: `town ${id}`, at: [place.position[0], 0, place.position[2] + TOWN_REACH * 0.7], title: id === myId ? 'Your town' : `${name}'s town`, more: null, press: () => { visitTown(id) } }] : []
    }) : []
    const own = (name: Named) => Number(name.more !== 'Yours' && name.title !== 'Your town')
    return [...seated, ...standing].sort((a, b) => own(a) - own(b))
  }, [state, myId, towns])

  useEffect(() => {
    useLabels.setState(Object.fromEntries(names.map(({ id, at, title, more, press }) => [id, { at, title, more, lit: false, press }])))
    return () => { for (const { id } of names) dropLabel(id) }
  }, [names])

  useFrame(({ camera }) => {
    const shown = names.flatMap(({ id, at }) => {
      const element = labelElements.get(id)
      if (!element) return []
      point.set(...at).project(camera)
      return [{ element, behind: point.z >= 1, x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height, wide: element.offsetWidth, high: element.offsetHeight }]
    }).filter(({ element, behind }) => { if (behind) element.style.visibility = 'hidden'; return !behind })
    const { top, right, bottom, left } = useBoard.getState().cover ?? NO_INSETS
    const clear = { top: layout === 'landscape' ? Math.max(top, STRIP) : top, right, bottom: bottom + (layout === 'portrait' ? SLIP : 0), left }
    const places = placeNames(shown, width, height, clear)
    shown.forEach(({ element, wide }, i) => {
      const place = places[i]
      element.style.visibility = place ? 'visible' : 'hidden'
      if (place) element.style.transform = `translate(${(place.x - wide / 2).toFixed(1)}px, ${place.y.toFixed(1)}px)`
    })
  }, AFTER_CAMERA)
  return null
}
