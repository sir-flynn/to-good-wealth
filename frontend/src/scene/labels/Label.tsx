import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useId } from 'react'
import { Vector3 } from 'three'
import { director } from '../camera/director'
import type { Vec3 } from '../layout'
import { dropLabel, labelElements, useLabels } from './anchors'

const AFTER_CAMERA = -0.5
const EDGE_PX = 8
const HEADER_PX = 48 // the bar across the top of an upright window, which would hide a label
const point = new Vector3()

interface Props { at: Vec3; title: string; more?: string | null; lit?: boolean }

/** Ordinary text on the page, pinned to a point in the scene. */
export function Label({ at: [x, y, z], title, more = null, lit = false }: Props) {
  const id = useId()
  const { width, height } = useThree(s => s.size)
  const above = EDGE_PX + (height > width ? HEADER_PX : 0)

  useEffect(() => {
    useLabels.setState({ [id]: { at: [x, y, z], title, more, lit } })
  }, [id, x, y, z, title, more, lit])
  useEffect(() => () => dropLabel(id), [id])

  useFrame(({ camera }) => {
    const element = labelElements.get(id)
    if (!element) return
    point.set(x, y, z).project(camera)
    const half = element.offsetWidth / 2 + EDGE_PX
    const left = Math.min(width - half, Math.max(half, ((point.x + 1) / 2) * width))
    const top = Math.max(element.offsetHeight + above, ((1 - point.y) / 2) * height)
    element.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) translate(-50%, -100%)`
    // the camera goes along with a piece for a moment only, so what it leaves behind is not told of at the edge
    const behind = director.visit?.subject.kind === 'piece' && Math.max(Math.abs(point.x), Math.abs(point.y)) > 1
    element.style.visibility = point.z < 1 && !behind ? 'visible' : 'hidden'
  }, AFTER_CAMERA)

  return null
}
